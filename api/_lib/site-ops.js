// Site-wide things: settings, activity log, publishing, and the optional Google Drive folder import.
import { audit } from "./guard.js";
import { bump } from "./guard.js";
import { Fail, Bad } from "./validate.js";
import { settingsOf, computeRecent } from "./catalog.js";
import { tokenFor } from "./project-ops.js";
import { pubState } from "./auth-ops.js";
import { PHOTO_ID } from "./validate.js";

export async function opSettingsSave(ctx, b) {
  const days = Number(b.recentDays), max = Number(b.recentMax);
  if (!Number.isInteger(days) || days < 1 || days > 365) throw new Bad("Days must be a whole number from 1 to 365.", "recentDays");
  if (!Number.isInteger(max) || max < 1 || max > 12) throw new Bad("Maximum must be a whole number from 1 to 12.", "recentMax");
  await ctx.db.collection("settings").updateOne({ _id: "site" }, { $set: { recentDays: days, recentMax: max, changedAt: new Date() } }, { upsert: true });
  await audit(ctx.db, ctx, "settings.save", "recent", { days, max });
  return await pubState(ctx.db);
}

export async function opAuditList(ctx, b) {
  let q = {};
  if (b.before != null) {
    const t = typeof b.before === "string" ? new Date(b.before) : null;
    if (!t || Number.isNaN(t.getTime())) throw new Bad("Invalid date.", "before");
    q = { at: { $lt: t } };
  }
  const rows = await ctx.db.collection("audit").find(q).sort({ at: -1 }).limit(60).toArray();
  return { rows: rows.map((r) => ({ id: r._id, at: new Date(r.at).toISOString(), actor: r.actor ? r.actor.name || r.actor.email : "", email: r.actor ? r.actor.email : "", action: r.action, target: r.target || "", ip: r.ip || "" })) };
}

export async function opPublishStatus(ctx) { return await pubState(ctx.db); }

// What "Publish" does: asks Vercel to rebuild the site. The build reads the catalog from the database and bakes it into the pages.
export async function recordPublish(db, by) {
  const list = await db.collection("projects").find({ status: "published" }).limit(2000).toArray();
  const settings = (await db.collection("settings").findOne({ _id: "site" })) || {};
  await db.collection("settings").updateOne({ _id: "site" }, { $set: { lastPublishAt: new Date(), lastPublishBy: by, publishedRecent: computeRecent(list, settings) } }, { upsert: true });
}

export async function triggerHook() {
  const hook = (process.env.VERCEL_DEPLOY_HOOK_URL || "").trim();
  let u;
  try { u = new URL(hook); } catch { u = null; }
  if (!u || u.protocol !== "https:" || u.hostname !== "api.vercel.com") throw new Fail(503, "no_hook", "Publishing is not connected yet. Add VERCEL_DEPLOY_HOOK_URL in Vercel (see README-SETUP).");
  let r;
  try { r = await fetch(u.href, { method: "POST", redirect: "error", signal: AbortSignal.timeout(8000) }); } catch { throw new Fail(502, "hook_failed", "Could not reach Vercel. Try again in a minute."); }
  if (!r.ok) throw new Fail(502, "hook_failed", "Vercel did not accept the publish request. Check the Deploy Hook in Vercel settings.");
}

export async function opPublish(ctx) {
  const { db, user } = ctx;
  if ((await bump(db, "publish:global", 20000)) > 1) throw new Fail(429, "too_fast", "A publish was just started. Wait about 20 seconds.");
  await triggerHook();
  await recordPublish(db, user.name);
  await audit(db, ctx, "publish");
  return await pubState(db);
}

// optional: list the pictures inside a Drive folder (needs GOOGLE_API_KEY and the folder shared as "Anyone with the link")
export async function opDriveFolder(ctx, b) {
  const key = (process.env.GOOGLE_API_KEY || "").trim();
  if (!key) throw new Fail(400, "no_drive_key", "Folder import is not switched on. Paste the photo links instead, or add GOOGLE_API_KEY (see README-SETUP).");
  if (typeof b.folder !== "string" || !PHOTO_ID.test(b.folder)) throw new Bad("That does not look like a Drive folder link.", "folder");
  const files = [];
  let page = "";
  for (let i = 0; i < 3 && files.length < 120; i++) {
    const q = new URLSearchParams({ q: `'${b.folder}' in parents and mimeType contains 'image/' and trashed = false`, fields: "nextPageToken,files(id,name)", pageSize: "100", orderBy: "name", supportsAllDrives: "true", includeItemsFromAllDrives: "true", key });
    if (page) q.set("pageToken", page);
    let r;
    try { r = await fetch("https://www.googleapis.com/drive/v3/files?" + q, { redirect: "error", signal: AbortSignal.timeout(8000) }); } catch { throw new Fail(502, "drive_failed", "Could not reach Google Drive. Try again."); }
    if (!r.ok) throw new Fail(r.status === 404 || r.status === 403 ? 400 : 502, "drive_failed", "Google would not list that folder. Check that it is shared as \"Anyone with the link\" and that the API key allows the Drive API.");
    const j = await r.json();
    for (const f of j.files || []) if (PHOTO_ID.test(f.id)) files.push({ id: f.id, name: String(f.name || "").slice(0, 80), tok: tokenFor(f.id) });
    page = j.nextPageToken || "";
    if (!page) break;
  }
  return { files: files.slice(0, 120) };
}
