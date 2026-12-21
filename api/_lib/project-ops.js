// Projects (the catalog): list, open, add, edit, publish/archive, delete. Every value is validated before it touches the database.
import { randomHex } from "./crypto.js";
import { sealId } from "./token.js";
import { audit } from "./guard.js";
import { computeRecent, settingsOf } from "./catalog.js";
import { Fail, Bad, validateProject, slugify, recordId, oneOf, STATUSES, parseDriveInput } from "./validate.js";

export const iso = (d) => (d ? new Date(d).toISOString() : "");
export const who = (u) => ({ id: u._id, name: u.name });

export const tokenFor = (id) => {
  const s = (process.env.MEDIA_SECRET || "").trim();
  return s ? sealId(id, s) : "";
};

// the crop of the photo used as the thumbnail (cover, else the first photo), so the list shows it the way the site will
function thumbCrop(p) {
  const id = p.cover || (p.photos || [])[0] || "";
  const c = id && (p.crops || []).find((x) => x && x.id === id);
  return c ? { x: c.x, y: c.y, w: c.w, h: c.h } : null;
}

function view(p, full = false) {
  const base = {
    id: p._id, slug: p.slug, title: p.title, client: p.client || "", category: p.category, date: p.date, status: p.status,
    recent: p.recent || "auto", highlight: !!p.highlight, badge: p.badge || "", cover: p.cover || "", photoCount: (p.photos || []).length,
    thumb: tokenFor(p.cover || (p.photos || [])[0] || ""), thumbCrop: thumbCrop(p), videoCount: (p.videos || []).length, galleryUrl: p.galleryUrl || "", updatedAt: iso(p.updatedAt), updatedBy: (p.updatedBy && p.updatedBy.name) || "",
  };
  if (!full) return base;
  return { ...base, tags: p.tags || [], blurb: p.blurb || "", photos: (p.photos || []).map((id) => ({ id, tok: tokenFor(id) })), crops: (p.crops || []).map((c) => ({ id: c.id, x: c.x, y: c.y, w: c.w, h: c.h })),
    videos: (p.videos || []).map((v) => ({ id: v.id, tok: tokenFor(v.id), title: v.title || "", thumb: v.thumb || "", thumbTok: v.thumb ? tokenFor(v.thumb) : "", feature: v.feature !== false })), createdAt: iso(p.createdAt), createdBy: (p.createdBy && p.createdBy.name) || "" };
}

export async function touch(db) {
  await db.collection("settings").updateOne({ _id: "site" }, { $set: { changedAt: new Date() } }, { upsert: true });
}

const allCategories = (list) => {
  const n = new Map();
  for (const p of list) n.set(p.category, (n.get(p.category) || 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map((e) => e[0]);
};

export async function opProjectsList(ctx) {
  const list = await ctx.db.collection("projects").find({}).sort({ date: -1 }).limit(1000).toArray();
  const tags = new Map();
  for (const p of list) for (const t of p.tags || []) tags.set(t, (tags.get(t) || 0) + 1);
  const settings = (await ctx.db.collection("settings").findOne({ _id: "site" })) || {};
  // which projects are on the "Recent" bar right now (same rule the build uses), so the list can show it
  return { projects: list.map((p) => view(p)), recentNow: computeRecent(list, settings), categories: allCategories(list), tags: [...tags.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map((e) => e[0]) };
}

export async function opProjectsGet(ctx, b) {
  const p = await ctx.db.collection("projects").findOne({ _id: recordId(b.id) });
  if (!p) throw new Fail(404, "not_found", "That project was not found. It may have been deleted.");
  return { project: view(p, true) };
}

export async function opProjectsSave(ctx, b) {
  const { db, user } = ctx;
  const known = allCategories(await db.collection("projects").find({}).limit(1000).toArray());
  const v = validateProject(b.project, { knownCategories: known });
  const now = new Date();

  if (!b.id) {
    let slug = slugify(v.title);
    const taken = async (s) => !!(await db.collection("projects").findOne({ slug: s }));
    for (let i = 2; await taken(slug); i++) slug = slugify(v.title).slice(0, 44) + "-" + i;
    const doc = { _id: randomHex(12), slug, ...v, createdAt: now, createdBy: who(user), updatedAt: now, updatedBy: who(user) };
    try { await db.collection("projects").insertOne(doc); } catch (e) { if (e && e.code === 11000) throw new Fail(409, "conflict", "Another project was saved at the same time. Please try again."); throw e; }
    await touch(db);
    await audit(db, ctx, "project.create", doc.title, { id: doc._id, status: doc.status });
    return { project: view(doc, true) };
  }

  const id = recordId(b.id);
  const old = await db.collection("projects").findOne({ _id: id });
  if (!old) throw new Fail(404, "not_found", "That project was not found. It may have been deleted.");
  // two people editing the same project: the second save is refused instead of silently erasing the first
  if (typeof b.base !== "string" || b.base !== iso(old.updatedAt)) throw new Fail(409, "stale", `${(old.updatedBy && old.updatedBy.name) || "Someone"} changed this project while you were editing. Reload it to see their changes.`);
  await db.collection("projects").updateOne({ _id: id }, { $set: { ...v, updatedAt: now, updatedBy: who(user) } });
  await touch(db);
  await audit(db, ctx, "project.update", v.title, { id, status: v.status });
  return { project: view({ ...old, ...v, updatedAt: now, updatedBy: who(user) }, true) };
}

export async function opProjectsSetStatus(ctx, b) {
  const { db, user } = ctx;
  const id = recordId(b.id), status = oneOf(b.status, STATUSES, "status");
  const old = await db.collection("projects").findOne({ _id: id });
  if (!old) throw new Fail(404, "not_found", "That project was not found.");
  const now = new Date();
  await db.collection("projects").updateOne({ _id: id }, { $set: { status, updatedAt: now, updatedBy: who(user) } });
  await touch(db);
  await audit(db, ctx, "project.status", old.title, { id, status });
  return { project: view({ ...old, status, updatedAt: now, updatedBy: who(user) }) };
}

// the star in the list: show or hide the "highlight" mark without opening the project
export async function opProjectsSetHighlight(ctx, b) {
  const { db, user } = ctx;
  const id = recordId(b.id);
  if (typeof b.highlight !== "boolean") throw new Bad("Say whether the project is a highlight (true or false).", "highlight");
  const old = await db.collection("projects").findOne({ _id: id });
  if (!old) throw new Fail(404, "not_found", "That project was not found.");
  const now = new Date();
  await db.collection("projects").updateOne({ _id: id }, { $set: { highlight: b.highlight, updatedAt: now, updatedBy: who(user) } });
  await touch(db);
  await audit(db, ctx, "project.highlight", old.title, { id, highlight: b.highlight });
  return { project: view({ ...old, highlight: b.highlight, updatedAt: now, updatedBy: who(user) }) };
}

// owners only. Editors use "Archive", which hides the project but keeps it.
export async function opProjectsDelete(ctx, b) {
  const { db } = ctx;
  const id = recordId(b.id);
  const old = await db.collection("projects").findOne({ _id: id });
  if (!old) throw new Fail(404, "not_found", "That project was not found.");
  await db.collection("projects").deleteOne({ _id: id });
  await touch(db);
  await audit(db, ctx, "project.delete", old.title, { id, slug: old.slug });
  return {};
}

// paste anything (links, IDs, a whole list) and get clean IDs + preview codes back
export async function opPhotosResolve(ctx, b) {
  if (typeof b.text !== "string") throw new Bad("Paste at least one Drive link or ID.", "text");
  const r = parseDriveInput(b.text);
  return { files: r.files.map((id) => ({ id, tok: tokenFor(id) })), folders: r.folders, rejected: r.rejected.slice(0, 10) };
}
