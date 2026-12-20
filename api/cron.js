// DAILY CHECK (optional). "Recent" is decided by date, so a project can age out of "Recent" without anyone touching the admin.
// Once a day Vercel calls this; if the list of recent projects would now be different from the one on the live site, it asks Vercel to rebuild.
// It does nothing unless CRON_SECRET, the database and the Deploy Hook are all set. Only Vercel (which knows CRON_SECRET) can run it.
import { getDb } from "./_lib/db.js";
import { safeEqual } from "./_lib/crypto.js";
import { computeRecent } from "./_lib/catalog.js";
import { triggerHook, recordPublish } from "./_lib/site-ops.js";
import { json } from "./_lib/http.js";

export default async function handler(req, res) {
  const secret = (process.env.CRON_SECRET || "").trim();
  if (!secret || !(process.env.MONGODB_URI || "").trim() || !(process.env.VERCEL_DEPLOY_HOOK_URL || "").trim()) return json(res, 200, { ok: true, skipped: "not configured" });
  if (!safeEqual(String(req.headers.authorization || ""), `Bearer ${secret}`)) return json(res, 401, { ok: false });
  try {
    const db = await getDb();
    const settings = (await db.collection("settings").findOne({ _id: "site" })) || {};
    const list = await db.collection("projects").find({ status: "published" }).limit(2000).toArray();
    const now = computeRecent(list, settings);
    const before = Array.isArray(settings.publishedRecent) ? settings.publishedRecent : null;
    if (before && JSON.stringify(before) === JSON.stringify(now)) return json(res, 200, { ok: true, rebuilt: false });
    await triggerHook();
    await recordPublish(db, "Daily check");
    return json(res, 200, { ok: true, rebuilt: true });
  } catch (e) {
    console.error("[cron]", e && e.message);
    return json(res, 500, { ok: false });
  }
}
