// Login sessions. The browser only ever holds a random code in an httpOnly cookie (JavaScript on the page cannot read it).
// The database stores only a hash of that code, so a leaked database cannot be used to sign in.
import { randomToken, randomHex, sha256, safeEqual } from "./crypto.js";

export const IDLE_MS = 2 * 3600 * 1000;      // signed out after 2 hours without activity
export const ABSOLUTE_MS = 12 * 3600 * 1000; // and after 12 hours no matter what
export const PENDING_MS = 15 * 60 * 1000;    // half-finished logins (password done, 2FA not yet) expire in 15 minutes

export const isSecure = (req) => String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim() === "https" || !!(req.socket && req.socket.encrypted);
// "__Host-" makes browsers refuse the cookie unless it is Secure, sent to this exact host only, and not overridable by sibling subdomains.
const cookieName = (req) => (isSecure(req) ? "__Host-lumo_sid" : "lumo_sid");

function readCookie(req, name) {
  for (const part of String(req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}

// a response can carry several cookies (the sign-in one and the "remembered device" one), so add to the header instead of replacing it
function addCookie(res, line) {
  const prev = res.getHeader("Set-Cookie");
  res.setHeader("Set-Cookie", prev ? [].concat(prev, line) : line);
}
export function setSessionCookie(req, res, token) {
  const flags = "Path=/; HttpOnly; SameSite=Strict" + (isSecure(req) ? "; Secure" : "");
  addCookie(res, `${cookieName(req)}=${token}; ${flags}`);
}
export function clearSessionCookie(req, res) {
  const flags = "Path=/; HttpOnly; SameSite=Strict; Max-Age=0" + (isSecure(req) ? "; Secure" : "");
  addCookie(res, `${cookieName(req)}=; ${flags}`);
}

// ---- remembered devices ("Remember this device").
// After a FULL sign-in (password and 2-step code) the person may tick "remember this device". The browser then holds a second random code in its own
// httpOnly cookie. Later, when there is no sign-in any more (browser closed, or 2 hours idle), that code quietly signs the same person in again.
// The database keeps only a hash of the code (a leaked database cannot be used to sign in), the code changes every time it is used, it dies after
// 30 days without a visit (90 days at the most), it only works in the same kind of browser, and it can be forgotten at any time.
export const DEVICE_MS = 30 * 24 * 3600 * 1000;
export const DEVICE_MAX_MS = 90 * 24 * 3600 * 1000;
export const GRACE_MS = 2 * 60 * 1000;           // the code that was just replaced still works for 2 minutes (two tabs opening at the same moment)
export const STEPUP_MS = 15 * 60 * 1000;          // after typing the authenticator code again, risky actions are open for 15 minutes
export const MAX_DEVICES = 10;                    // per person; the least recently used one is dropped
const devCookieName = (req) => (isSecure(req) ? "__Host-lumo_dev" : "lumo_dev");
export function setDeviceCookie(req, res, token) {
  const flags = `Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(DEVICE_MS / 1000)}` + (isSecure(req) ? "; Secure" : "");
  addCookie(res, `${devCookieName(req)}=${token}; ${flags}`);
}
export function clearDeviceCookie(req, res) {
  const flags = "Path=/; HttpOnly; SameSite=Strict; Max-Age=0" + (isSecure(req) ? "; Secure" : "");
  addCookie(res, `${devCookieName(req)}=; ${flags}`);
}
export function readDeviceToken(req) {
  const t = readCookie(req, devCookieName(req));
  return t && t.length <= 100 && /^[\w-]+$/.test(t) ? t : "";
}
// the kind of browser, without version numbers (a browser update must not make the device forget itself)
export const deviceUa = (req) => sha256(String(req.headers["user-agent"] || "").replace(/[0-9._]+/g, "#"));
export function deviceLabel(req) {
  const ua = String(req.headers["user-agent"] || "");
  const br = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\/|CriOS/.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Mac OS X|Macintosh/.test(ua) ? "Mac" : /Linux|X11/.test(ua) ? "Linux" : "a device";
  return `${br} on ${os}`;
}

export async function rememberDevice(db, user, req, res) {
  const token = randomToken(32), now = Date.now(), c = db.collection("devices");
  const old = readDeviceToken(req);
  if (old) await c.deleteOne({ th: sha256(old) }); // this browser was remembered before: replace that record, do not pile up
  const doc = { _id: randomHex(12), uid: user._id, th: sha256(token), prev: "", prevUntil: 0, ua: deviceUa(req), label: deviceLabel(req), createdAt: now, authAt: now, lastUsed: now, expireAt: new Date(now + DEVICE_MS) };
  await c.insertOne(doc);
  const mine = await c.find({ uid: user._id }).sort({ lastUsed: -1 }).limit(100).toArray();
  for (const d of mine.slice(MAX_DEVICES)) await c.deleteOne({ _id: d._id });
  setDeviceCookie(req, res, token);
  return doc;
}

// what the browser's device code points to: { dev, viaPrev } (usable), { dev, reused } (an OLD code came back: stolen or replayed), or null
export async function findDevice(db, req) {
  const token = readDeviceToken(req);
  if (!token) return null;
  const h = sha256(token), c = db.collection("devices");
  let dev = await c.findOne({ th: h });
  if (dev) return { dev, h, viaPrev: false };
  dev = await c.findOne({ prev: h });
  if (dev) return Date.now() <= dev.prevUntil ? { dev, h, viaPrev: true } : { dev, h, reused: true };
  return { dev: null, h };
}
export async function currentDeviceId(db, req) {
  const token = readDeviceToken(req);
  if (!token) return null;
  const d = await db.collection("devices").findOne({ th: sha256(token) });
  return d ? d._id : null;
}
export const destroyUserDevices = (db, uid, exceptId = null) =>
  db.collection("devices").deleteMany(exceptId ? { uid, _id: { $ne: exceptId } } : { uid });

const uaHash = (req) => sha256(String(req.headers["user-agent"] || ""));

export async function createSession(db, user, req, ip, extra = {}) {
  const token = randomToken(32);
  const now = Date.now();
  const doc = {
    _id: sha256(token), uid: user._id, csrf: randomToken(24), ua: uaHash(req), ip: String(ip || "").slice(0, 64),
    createdAt: now, lastSeen: now, absExp: now + PENDING_MS, expireAt: new Date(now + PENDING_MS), mfaOk: false, okAt: 0, enroll: null, ...extra,
  };
  await db.collection("sessions").insertOne(doc);
  return { token, doc };
}

// Called once the person has finished every login step.
export async function promote(db, sess, extra = {}) {
  const now = Date.now();
  const patch = { mfaOk: true, okAt: now, lastSeen: now, absExp: now + ABSOLUTE_MS, expireAt: new Date(now + ABSOLUTE_MS), enroll: null, ...extra };
  await db.collection("sessions").updateOne({ _id: sess._id }, { $set: patch });
  Object.assign(sess, patch);
}

// What does this person still have to do? "ok" means fully signed in.
// Order matters: a person who already has 2-step must pass it BEFORE anything else (even changing a temporary password),
// so a leaked temporary password alone never gets anyone past the first screen.
export function nextStep(user, sess) {
  const hasMfa = !!(user.totp && user.totp.enabled);
  if (hasMfa && !sess.mfaOk) return "mfa";
  if (user.mustChange) return "change";
  if (!hasMfa) return "enroll";
  return "ok";
}

export async function loadSession(db, req) {
  const token = readCookie(req, cookieName(req));
  if (!token || token.length > 100 || !/^[\w-]+$/.test(token)) return null;
  const id = sha256(token);
  const sess = await db.collection("sessions").findOne({ _id: id });
  if (!sess) return null;
  const now = Date.now();
  const dead = now > sess.absExp || (sess.okAt && now - sess.lastSeen > IDLE_MS) || !safeEqual(sess.ua, uaHash(req));
  if (dead) { await db.collection("sessions").deleteOne({ _id: id }); return null; }
  const user = await db.collection("users").findOne({ _id: sess.uid });
  if (!user || user.disabled) { await db.collection("sessions").deleteOne({ _id: id }); return null; }
  if (now - sess.lastSeen > 60000) {
    sess.lastSeen = now;
    await db.collection("sessions").updateOne({ _id: id }, { $set: { lastSeen: now } });
  }
  return { sess, user };
}

export const destroySession = (db, sess) => db.collection("sessions").deleteOne({ _id: sess._id });
// signs the person out everywhere AND forgets their remembered devices (so a reset password, a disabled account or "sign out everywhere" really means it).
// exceptId / exceptDevice keep the one you are using right now.
export async function destroyUserSessions(db, uid, exceptId = null, exceptDevice = null) {
  await destroyUserDevices(db, uid, exceptDevice);
  return db.collection("sessions").deleteMany(exceptId ? { uid, _id: { $ne: exceptId } } : { uid });
}
