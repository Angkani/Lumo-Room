// Sign-in steps: first-time setup, password login, 2-factor (authenticator app), recovery codes, password change.
import { hashPassword, verifyPassword, randomHex, randomToken, sha256, safeEqual, encrypt, decrypt, recoveryCode, hashRecovery } from "./crypto.js";
import { newSecret, verifyTotp, otpauthUri } from "./totp.js";
import {
  createSession, promote, nextStep, setSessionCookie, clearSessionCookie, destroySession, destroyUserSessions,
  rememberDevice, findDevice, currentDeviceId, setDeviceCookie, clearDeviceCookie, readDeviceToken, deviceUa, DEVICE_MS, DEVICE_MAX_MS, GRACE_MS, STEPUP_MS,
} from "./session.js";
import { peek, bump, clear, keyOf, audit } from "./guard.js";
import { Fail, Bad, email as vEmail, clean, checkPassword } from "./validate.js";
import { settingsOf } from "./catalog.js";
import { deskOn } from "./desk-access.js";

const WINDOW = 15 * 60 * 1000;
const LIMIT_EMAIL = 5, LIMIT_IP = 20, LIMIT_MFA = 5, LIMIT_MFA_USER = 10;

export const meView = (u) => ({
  id: u._id, email: u.email, name: u.name, role: u.role, desk: deskOn(u),
  mfa: !!(u.totp && u.totp.enabled), recoveryLeft: Array.isArray(u.recovery) ? u.recovery.length : 0,
});

export function publicConfig() {
  return { drive: !!(process.env.GOOGLE_API_KEY || "").trim(), publish: !!(process.env.VERCEL_DEPLOY_HOOK_URL || "").trim(), previews: !!(process.env.MEDIA_SECRET || "").trim(), snapshot: !!(process.env.PAGESPEED_API_KEY || "").trim() };
}

let dummy = null; // used so an unknown email takes the same time as a wrong password
const dummyHash = async (secret) => dummy || (dummy = await hashPassword("not-a-real-password", secret));

async function pubState(db) {
  const s = (await db.collection("settings").findOne({ _id: "site" })) || {};
  const at = (d) => (d ? new Date(d).getTime() : 0);
  return {
    settings: settingsOf(s),
    publish: { changedAt: at(s.changedAt), lastPublishAt: at(s.lastPublishAt), lastPublishBy: s.lastPublishBy || "", pending: at(s.changedAt) > at(s.lastPublishAt) },
  };
}
export { pubState };

// ---- a remembered device signs the person in again without a password or code (see "remembered devices" in session.js)
export async function deviceLogin(ctx) {
  const { db, req, res, ip } = ctx;
  const f = await findDevice(db, req);
  if (!f) return null;
  const devices = db.collection("devices");
  if (!f.dev) { clearDeviceCookie(req, res); return null; }   // a code nobody knows: forget it
  const dev = f.dev, now = Date.now();
  const user = await db.collection("users").findOne({ _id: dev.uid });
  if (f.reused) {
    // an OLD code came back after it was replaced: somebody copied it. Forget this device completely; the real owner just signs in again.
    await devices.deleteOne({ _id: dev._id });
    clearDeviceCookie(req, res);
    await audit(db, { user }, "device.reuse", dev.label || "", { device: dev._id });
    return null;
  }
  const dead = now > new Date(dev.expireAt).getTime() || now > dev.createdAt + DEVICE_MAX_MS || !user || user.disabled || !(user.totp && user.totp.enabled)
    || !safeEqual(dev.ua, deviceUa(req));
  if (dead) { await devices.deleteOne({ _id: dev._id }); clearDeviceCookie(req, res); return null; }
  if (!f.viaPrev) {
    // every use hands out a fresh code; the one just used keeps working for a couple of minutes. If another tab got there first, it already set the new cookie.
    const token = randomToken(32);
    const r = await devices.updateOne({ _id: dev._id, th: f.h }, { $set: { th: sha256(token), prev: f.h, prevUntil: now + GRACE_MS, lastUsed: now, expireAt: new Date(Math.min(now + DEVICE_MS, dev.createdAt + DEVICE_MAX_MS)) } });
    if (r.matchedCount) setDeviceCookie(req, res, token);
  }
  const made = await createSession(db, user, req, ip);
  await promote(db, made.doc, { viaDevice: true, authAt: dev.authAt || dev.createdAt, stepUpAt: 0 });
  setSessionCookie(req, res, made.token);
  ctx.user = user;
  await audit(db, ctx, "login.device", user.email, { device: dev.label || "" });
  return { user, sess: made.doc };
}
// ---- what the page asks first: who am I, and what step am I on?
export async function opSession(ctx) {
  const { db } = ctx;
  if (!ctx.user) { const d = await deviceLogin(ctx); if (d) { ctx.user = d.user; ctx.sess = d.sess; } }
  const { user, sess } = ctx;
  if (!user) {
    const n = await db.collection("users").countDocuments({});
    const setup = n === 0 ? ((process.env.SETUP_TOKEN || "").trim().length >= 16 ? "setup" : "setup-closed") : "anon";
    return { state: setup };
  }
  const step = nextStep(user, sess);
  const out = { state: step, csrf: sess.csrf, user: meView(user), config: publicConfig() };
  if (step === "ok") Object.assign(out, await pubState(db));
  return out;
}

// ---- first owner. Only works while there are zero users, and needs SETUP_TOKEN from the Vercel settings.
export async function opSetupCreate(ctx, b) {
  const { db, secret, ip } = ctx;
  const expected = (process.env.SETUP_TOKEN || "").trim();
  if (expected.length < 16) throw new Fail(403, "setup_closed", "Setup is not enabled. Add SETUP_TOKEN (16+ characters) in Vercel and redeploy.");
  const ipKey = keyOf("setup:ip", ip);
  if ((await peek(db, ipKey)) >= LIMIT_MFA) throw new Fail(429, "locked", "Too many attempts. Try again in 15 minutes.");
  if (typeof b.token !== "string" || !safeEqual(b.token.trim(), expected)) {
    await bump(db, ipKey, WINDOW);
    await audit(db, ctx, "setup.badtoken");
    throw new Fail(403, "bad_token", "That setup token is not right.");
  }
  if ((await db.collection("users").countDocuments({})) > 0) throw new Fail(409, "setup_done", "Setup was already completed. Sign in instead.");
  const em = vEmail(b.email), name = clean(b.name, { min: 1, max: 60, field: "name", label: "Name" });
  checkPassword(b.password, { email: em, name });
  // two people pressing the button at the same moment cannot both win
  try { await db.collection("meta").insertOne({ _id: "setup-lock", at: new Date() }); } catch (e) { if (e && e.code === 11000) throw new Fail(409, "busy", "Setup is already running."); throw e; }
  try {
    if ((await db.collection("users").countDocuments({})) > 0) throw new Fail(409, "setup_done", "Setup was already completed. Sign in instead.");
    const user = { _id: randomHex(12), email: em, name, role: "owner", passHash: await hashPassword(b.password, secret), mustChange: false, totp: { enabled: false, secretEnc: "", lastStep: 0 }, recovery: [], disabled: false, createdAt: new Date(), createdBy: "setup", lastLoginAt: new Date() };
    await db.collection("users").insertOne(user);
    ctx.user = user;
    await audit(db, ctx, "setup.owner", em);
    const { token, doc } = await createSession(db, user, ctx.req, ip);
    setSessionCookie(ctx.req, ctx.res, token);
    return { state: nextStep(user, doc), csrf: doc.csrf, user: meView(user), config: publicConfig() };
  } finally {
    await db.collection("meta").deleteOne({ _id: "setup-lock" }).catch(() => {});
  }
}

// ---- password step
export async function opLogin(ctx, b) {
  const { db, secret, ip } = ctx;
  const em = typeof b.email === "string" ? b.email.trim().toLowerCase().slice(0, 254) : "";
  const pw = typeof b.password === "string" ? b.password.slice(0, 300) : "";
  if (!em || !pw) throw new Fail(400, "invalid", "Enter your email and password.");
  const eKey = keyOf("login:email", em), iKey = keyOf("login:ip", ip);
  if ((await peek(db, eKey)) >= LIMIT_EMAIL || (await peek(db, iKey)) >= LIMIT_IP) {
    await bump(db, iKey, WINDOW); // hammering a locked account also burns this visitor's own allowance, and writes nothing else
    throw new Fail(429, "locked", "Too many attempts. Please wait 15 minutes and try again.");
  }
  const user = await db.collection("users").findOne({ email: em }); // em is always a plain string here, never an object
  const good = await verifyPassword(pw, user ? user.passHash : await dummyHash(secret), secret);
  if (!user || !good || user.disabled) {
    const n = await bump(db, eKey, WINDOW); await bump(db, iKey, WINDOW);
    await audit(db, ctx, n >= LIMIT_EMAIL ? "login.locked" : "login.fail", em); // the "locked" line is written once, when the lock starts
    if (n >= LIMIT_EMAIL) throw new Fail(429, "locked", "Too many attempts. Please wait 15 minutes and try again.");
    throw new Fail(401, "invalid", "Wrong email or password.");
  }
  await clear(db, eKey);
  await db.collection("users").updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
  const { token, doc } = await createSession(db, user, ctx.req, ip, b.remember === true ? { remember: true } : {});
  setSessionCookie(ctx.req, ctx.res, token);
  ctx.user = user;
  await audit(db, ctx, "login.password", user.email);
  return { state: nextStep(user, doc), csrf: doc.csrf, user: meView(user), config: publicConfig() };
}

export async function opLogout(ctx) {
  await destroySession(ctx.db, ctx.sess);
  clearSessionCookie(ctx.req, ctx.res);
  // signing out means signing out: this browser also stops being a remembered device
  const did = await currentDeviceId(ctx.db, ctx.req);
  if (did) await ctx.db.collection("devices").deleteOne({ _id: did });
  if (readDeviceToken(ctx.req)) clearDeviceCookie(ctx.req, ctx.res);
  await audit(ctx.db, ctx, "logout");
  return { state: "anon" };
}

export async function opLogoutAll(ctx) {
  await destroyUserSessions(ctx.db, ctx.user._id);   // also forgets every remembered device
  clearSessionCookie(ctx.req, ctx.res);
  if (readDeviceToken(ctx.req)) clearDeviceCookie(ctx.req, ctx.res);
  await audit(ctx.db, ctx, "logout.all");
  return { state: "anon" };
}

// ---- finishing a login: everything below ends with the session becoming fully signed in
async function mfaGate(ctx) {
  const { db, sess, user } = ctx;
  const sKey = keyOf("mfa:sess", sess._id), uKey = keyOf("mfa:user", user._id);
  if ((await peek(db, sKey)) >= LIMIT_MFA || (await peek(db, uKey)) >= LIMIT_MFA_USER) {
    await destroySession(db, sess);
    clearSessionCookie(ctx.req, ctx.res);
    await audit(db, ctx, "mfa.locked", user.email);
    throw new Fail(429, "locked", "Too many wrong codes. Please sign in again in 15 minutes.");
  }
  return { sKey, uKey };
}
const mfaFail = async (ctx, keys, why) => {
  await bump(ctx.db, keys.sKey, WINDOW); await bump(ctx.db, keys.uKey, WINDOW);
  await audit(ctx.db, ctx, "mfa.fail", ctx.user.email, { why });
  throw new Fail(401, "bad_code", why === "recovery" ? "That recovery code is not valid." : "That code is not right. Wait for a fresh one and try again.");
};

export async function opMfaVerify(ctx, b) {
  const { db, user, sess, secret } = ctx;
  const keys = await mfaGate(ctx);
  if (typeof b.recovery === "string" && b.recovery.trim()) {
    const h = hashRecovery(b.recovery.slice(0, 40), secret);
    const list = Array.isArray(user.recovery) ? user.recovery : [];
    if (!list.includes(h)) return mfaFail(ctx, keys, "recovery");
    const left = list.filter((x) => x !== h);
    const r = await db.collection("users").updateOne({ _id: user._id, recovery: h }, { $set: { recovery: left } });
    if (!r.matchedCount) return mfaFail(ctx, keys, "recovery"); // used twice at the same moment
    user.recovery = left;
    await audit(db, ctx, "mfa.recovery", user.email, { left: left.length });
  } else {
    const key = decrypt(user.totp.secretEnc, secret);
    const step = verifyTotp(key, b.code);
    const last = (user.totp && user.totp.lastStep) || 0;
    if (step < 0 || step <= last) return mfaFail(ctx, keys, "code"); // a code can only be used once
    const r = await db.collection("users").updateOne({ _id: user._id, "totp.lastStep": last }, { $set: { "totp.lastStep": step } });
    if (!r.matchedCount) return mfaFail(ctx, keys, "code");
    await audit(db, ctx, "mfa.ok", user.email);
  }
  await clear(db, keys.sKey); await clear(db, keys.uKey);
  await promote(db, sess);
  if (sess.remember) { await rememberDevice(db, user, ctx.req, ctx.res); await audit(db, ctx, "device.remember", user.email); }
  return { state: nextStep(user, sess), csrf: sess.csrf, user: meView(user), config: publicConfig(), ...(await pubState(db)) };
}

export async function opEnrollStart(ctx) {
  const { db, user, sess, secret } = ctx;
  const key = newSecret();
  await db.collection("sessions").updateOne({ _id: sess._id }, { $set: { enroll: { secretEnc: encrypt(key, secret) } } });
  const uri = otpauthUri(key, user.email, "Lumo Admin");
  const QR = (await import("qrcode")).default;
  const qr = await QR.toDataURL(uri, { margin: 2, width: 260, errorCorrectionLevel: "M" });
  return { secret: key.match(/.{1,4}/g).join(" "), qr };
}

export async function opEnrollConfirm(ctx, b) {
  const { db, user, sess, secret } = ctx;
  if (!sess.enroll || !sess.enroll.secretEnc) throw new Fail(400, "no_enroll", "Start again: scan the QR code first.");
  const keys = await mfaGate(ctx);
  const key = decrypt(sess.enroll.secretEnc, secret);
  const step = verifyTotp(key, b.code);
  if (step < 0) return mfaFail(ctx, keys, "code");
  const codes = Array.from({ length: 8 }, recoveryCode);
  await db.collection("users").updateOne({ _id: user._id }, { $set: { totp: { enabled: true, secretEnc: encrypt(key, secret), lastStep: step }, recovery: codes.map((c) => hashRecovery(c, secret)) } });
  user.totp = { enabled: true, lastStep: step };
  user.recovery = codes.map((c) => hashRecovery(c, secret));
  await clear(db, keys.sKey); await clear(db, keys.uKey);
  await promote(db, sess);
  await audit(db, ctx, "mfa.enrolled", user.email);
  if (sess.remember) { await rememberDevice(db, user, ctx.req, ctx.res); await audit(db, ctx, "device.remember", user.email); }
  return { state: "ok", csrf: sess.csrf, user: meView(user), config: publicConfig(), recoveryCodes: codes, ...(await pubState(db)) };
}

export async function opPassword(ctx, b) {
  const { db, user, sess, secret } = ctx;
  const key = keyOf("pw:user", user._id);
  if ((await peek(db, key)) >= LIMIT_EMAIL) throw new Fail(429, "locked", "Too many attempts. Try again in 15 minutes.");
  if (typeof b.current !== "string" || !(await verifyPassword(b.current.slice(0, 300), user.passHash, secret))) {
    await bump(db, key, WINDOW);
    await audit(db, ctx, "password.fail", user.email);
    throw new Fail(401, "invalid", "Your current password is not right.");
  }
  if (typeof b.next !== "string") throw new Bad("Enter a new password.", "next");
  try { checkPassword(b.next, { email: user.email, name: user.name }); } catch (e) { if (e instanceof Bad) throw new Bad(e.message, "next"); throw e; }
  if (b.next === b.current) throw new Bad("Pick a different password than the current one.", "next");
  await db.collection("users").updateOne({ _id: user._id }, { $set: { passHash: await hashPassword(b.next, secret), mustChange: false, passChangedAt: new Date() } });
  user.mustChange = false;
  await clear(db, key);
  await destroyUserSessions(db, user._id, sess._id, await currentDeviceId(db, ctx.req)); // every other device is signed out and forgotten; this one stays
  await audit(db, ctx, "password.changed", user.email);
  const step = nextStep(user, sess);
  return { state: step, csrf: sess.csrf, user: meView(user), config: publicConfig(), ...(step === "ok" ? await pubState(db) : {}) };
}

// ---- remembered devices: list, forget one
export async function opDevices(ctx) {
  const { db, user } = ctx;
  const here = await currentDeviceId(db, ctx.req);
  const list = await db.collection("devices").find({ uid: user._id }).sort({ lastUsed: -1 }).limit(20).toArray();
  return { devices: list.map((d) => ({ id: d._id, label: d.label || "Browser", createdAt: d.createdAt, lastUsed: d.lastUsed, current: d._id === here })) };
}
export async function opForgetDevice(ctx, b) {
  const { db, user } = ctx;
  const id = typeof b.id === "string" ? b.id.slice(0, 40) : "";
  const here = await currentDeviceId(db, ctx.req);
  const r = await db.collection("devices").deleteOne({ _id: id, uid: user._id }); // only ever one of your own
  if (!r.deletedCount) throw new Fail(404, "not_found", "That device is not on the list any more.");
  if (id === here) clearDeviceCookie(ctx.req, ctx.res);
  await audit(db, ctx, "device.forget", user.email);
  return {};
}

// ---- a remembered device is trusted for everyday work, but risky actions (managing people) ask for a fresh authenticator code first
export async function opStepUp(ctx, b) {
  const { db, user, sess, secret } = ctx;
  const keys = await mfaGate(ctx);
  const key = decrypt(user.totp.secretEnc, secret);
  const step = verifyTotp(key, b.code);
  const last = (user.totp && user.totp.lastStep) || 0;
  if (step < 0 || step <= last) return mfaFail(ctx, keys, "code");
  const r = await db.collection("users").updateOne({ _id: user._id, "totp.lastStep": last }, { $set: { "totp.lastStep": step } });
  if (!r.matchedCount) return mfaFail(ctx, keys, "code");
  user.totp.lastStep = step;
  await clear(db, keys.sKey); await clear(db, keys.uKey);
  const now = Date.now();
  await db.collection("sessions").updateOne({ _id: sess._id }, { $set: { stepUpAt: now } });
  await audit(db, ctx, "stepup.ok", user.email);
  return { minutes: Math.round(STEPUP_MS / 60000) };
}
