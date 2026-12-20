// Attempt counters (brute-force protection) and the activity log, both stored in the database.
import { sha256, randomHex } from "./crypto.js";

// ---- attempt counters. One document per key, for example "login:email:<hash>".
export async function peek(db, key) {
  const d = await db.collection("attempts").findOne({ _id: key });
  if (!d || d.resetAt <= Date.now()) return 0;
  return d.n || 0;
}

export async function bump(db, key, windowMs) {
  const c = db.collection("attempts");
  const now = Date.now();
  const old = await c.findOne({ _id: key });
  if (old && old.resetAt <= now) await c.deleteOne({ _id: key });
  const fresh = { resetAt: now + windowMs, exp: new Date(now + windowMs) };
  try {
    await c.updateOne({ _id: key }, { $inc: { n: 1 }, $setOnInsert: fresh }, { upsert: true });
  } catch (e) {
    if (e && e.code === 11000) await c.updateOne({ _id: key }, { $inc: { n: 1 } });
    else throw e;
  }
  const d = await c.findOne({ _id: key });
  return d ? d.n : 1;
}

export const clear = (db, key) => db.collection("attempts").deleteOne({ _id: key });
export const keyOf = (kind, value) => `${kind}:${sha256(String(value).toLowerCase())}`;

// ---- activity log. Never throws: a logging problem must not break the thing being logged.
export async function audit(db, ctx, action, target = "", meta = {}) {
  try {
    const a = ctx && ctx.user;
    await db.collection("audit").insertOne({
      _id: randomHex(12),
      at: new Date(),
      actor: a ? { id: a._id, email: a.email, name: a.name } : null,
      action,
      target: String(target || "").slice(0, 160),
      meta: JSON.parse(JSON.stringify(meta || {}, (k, v) => (typeof v === "string" ? v.slice(0, 200) : v))),
      ip: ctx && ctx.ip ? String(ctx.ip).slice(0, 64) : "",
    });
  } catch (e) {
    console.error("[admin] audit write failed:", e && e.message);
  }
}
