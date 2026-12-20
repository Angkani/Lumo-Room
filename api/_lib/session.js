// Login sessions. The browser only ever holds a random code in an httpOnly cookie (JavaScript on the page cannot read it).
// The database stores only a hash of that code, so a leaked database cannot be used to sign in.
import { randomToken, sha256, safeEqual } from "./crypto.js";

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

export function setSessionCookie(req, res, token) {
  const flags = "Path=/; HttpOnly; SameSite=Strict" + (isSecure(req) ? "; Secure" : "");
  res.setHeader("Set-Cookie", `${cookieName(req)}=${token}; ${flags}`);
}
export function clearSessionCookie(req, res) {
  const flags = "Path=/; HttpOnly; SameSite=Strict; Max-Age=0" + (isSecure(req) ? "; Secure" : "");
  res.setHeader("Set-Cookie", `${cookieName(req)}=; ${flags}`);
}

const uaHash = (req) => sha256(String(req.headers["user-agent"] || ""));

export async function createSession(db, user, req, ip) {
  const token = randomToken(32);
  const now = Date.now();
  const doc = {
    _id: sha256(token), uid: user._id, csrf: randomToken(24), ua: uaHash(req), ip: String(ip || "").slice(0, 64),
    createdAt: now, lastSeen: now, absExp: now + PENDING_MS, expireAt: new Date(now + PENDING_MS), mfaOk: false, okAt: 0, enroll: null,
  };
  await db.collection("sessions").insertOne(doc);
  return { token, doc };
}

// Called once the person has finished every login step.
export async function promote(db, sess) {
  const now = Date.now();
  const patch = { mfaOk: true, okAt: now, lastSeen: now, absExp: now + ABSOLUTE_MS, expireAt: new Date(now + ABSOLUTE_MS), enroll: null };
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
export const destroyUserSessions = (db, uid, exceptId = null) =>
  db.collection("sessions").deleteMany(exceptId ? { uid, _id: { $ne: exceptId } } : { uid });
