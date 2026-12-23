// Films that belong to no project, and the brands strip. (Films inside a project are edited with the project.)
import { randomHex } from "./crypto.js";
import { audit } from "./guard.js";
import { Fail, Bad, validateFilm, validateBrands, recordId, oneOf, oneDriveId, FILM_STATUSES } from "./validate.js";
import { tokenFor, iso, who, touch } from "./project-ops.js";

function view(f) {
  return {
    id: f._id, title: f.title, label: f.label || "", video: f.video, tok: tokenFor(f.video), thumb: f.thumb || "", thumbTok: f.thumb ? tokenFor(f.thumb) : "",
    date: f.date || "", link: f.link || "", status: f.status || "published", createdAt: iso(f.createdAt), updatedAt: iso(f.updatedAt), updatedBy: (f.updatedBy && f.updatedBy.name) || "",
  };
}

// Every film the website can show: the ones that belong to no project (editable here) and the ones inside projects
// (edited with the project, but listed here so this page matches what the website shows).
export async function opFilmsList(ctx) {
  const list = await ctx.db.collection("films").find({}).sort({ createdAt: -1 }).limit(500).toArray();
  const projects = await ctx.db.collection("projects").find({}).sort({ date: -1 }).limit(1000).toArray();
  const fromProjects = [];
  for (const p of projects) {
    const vs = p.videos || [];
    vs.forEach((v, i) => fromProjects.push({
      projectId: p._id, projectTitle: p.title, projectStatus: p.status, projectDate: p.date, index: i, count: vs.length,
      id: v.id, tok: tokenFor(v.id), title: v.title || "", thumb: v.thumb || "", thumbTok: v.thumb ? tokenFor(v.thumb) : "", feature: v.feature !== false,
    }));
  }
  const s = (await ctx.db.collection("settings").findOne({ _id: "site" })) || {};
  return { films: list.map(view), fromProjects, top: s.filmsTop || "", topAt: iso(s.filmsTopAt) };
}

// which film is the big one at the top of the Films page: "" = the newest film (automatic), or the Drive file of one film that is on the page
export async function opFilmsTop(ctx, b) {
  const { db, user } = ctx;
  const video = oneDriveId(b.video, { field: "video", label: "Film", required: false });
  let title = "";
  if (video) {
    const standalone = await db.collection("films").find({ status: "published" }).limit(500).toArray();
    const hit = standalone.find((f) => f.video === video);
    if (hit) title = hit.title;
    else {
      for (const p of await db.collection("projects").find({ status: "published" }).limit(1000).toArray()) {
        const v = (p.videos || []).find((x) => x.id === video && x.feature !== false);
        if (v) { title = v.title || p.title; break; }
      }
    }
    if (!title) throw new Fail(400, "not_featured", "That film is not on the Films page (it must be published and switched on for the Featured films).");
  }
  const now = new Date();
  await db.collection("settings").updateOne({ _id: "site" }, { $set: { filmsTop: video, filmsTopAt: now, filmsTopBy: who(user), changedAt: now } }, { upsert: true });
  await audit(db, ctx, "films.top", video ? title : "automatic (newest film)", { video: !!video });
  return { top: video };
}

// switch one project film on or off for the Featured films strip and page (it stays on its project page either way)
export async function opProjectFilmFeature(ctx, b) {
  const { db, user } = ctx;
  const id = recordId(b.id);
  const video = oneDriveId(b.video, { field: "video", label: "Film", required: true });
  if (typeof b.feature !== "boolean") throw new Bad("Say whether the film should be featured (true or false).", "feature");
  const old = await db.collection("projects").findOne({ _id: id });
  if (!old) throw new Fail(404, "not_found", "That project was not found. It may have been deleted.");
  const vs = (old.videos || []).map((v) => ({ ...v }));
  const i = vs.findIndex((v) => v.id === video);
  if (i < 0) throw new Fail(404, "not_found", "That film is no longer in the project. Reload the page.");
  vs[i].feature = b.feature;
  const now = new Date();
  await db.collection("projects").updateOne({ _id: id }, { $set: { videos: vs, updatedAt: now, updatedBy: who(user) } });
  await touch(db);
  await audit(db, ctx, "film.feature", `${vs[i].title || old.title}${b.feature ? "" : " (off)"}`, { id, feature: b.feature });
  return { feature: b.feature };
}

export async function opFilmsSave(ctx, b) {
  const { db, user } = ctx;
  const v = validateFilm(b.film);
  const now = new Date();
  if (!b.id) {
    if ((await db.collection("films").countDocuments({})) >= 500) throw new Fail(400, "limit", "That is a lot of films already (500). Remove old ones first.");
    const doc = { _id: randomHex(12), ...v, createdAt: now, createdBy: who(user), updatedAt: now, updatedBy: who(user) };
    await db.collection("films").insertOne(doc);
    await touch(db);
    await audit(db, ctx, "film.create", doc.title, { id: doc._id, status: doc.status });
    return { film: view(doc) };
  }
  const id = recordId(b.id);
  const old = await db.collection("films").findOne({ _id: id });
  if (!old) throw new Fail(404, "not_found", "That film was not found. It may have been deleted.");
  if (typeof b.base !== "string" || b.base !== iso(old.updatedAt)) throw new Fail(409, "stale", `${(old.updatedBy && old.updatedBy.name) || "Someone"} changed this film while you were editing. Reload it to see their changes.`);
  await db.collection("films").updateOne({ _id: id }, { $set: { ...v, updatedAt: now, updatedBy: who(user) } });
  await touch(db);
  await audit(db, ctx, "film.update", v.title, { id, status: v.status });
  return { film: view({ ...old, ...v, updatedAt: now, updatedBy: who(user) }) };
}

export async function opFilmsSetStatus(ctx, b) {
  const { db, user } = ctx;
  const id = recordId(b.id), status = oneOf(b.status, FILM_STATUSES, "status");
  const old = await db.collection("films").findOne({ _id: id });
  if (!old) throw new Fail(404, "not_found", "That film was not found.");
  const now = new Date();
  await db.collection("films").updateOne({ _id: id }, { $set: { status, updatedAt: now, updatedBy: who(user) } });
  await touch(db);
  await audit(db, ctx, "film.status", old.title, { id, status });
  return { film: view({ ...old, status, updatedAt: now, updatedBy: who(user) }) };
}

// owners only (editors can switch a film to "draft", which hides it)
export async function opFilmsDelete(ctx, b) {
  const { db } = ctx;
  const id = recordId(b.id);
  const old = await db.collection("films").findOne({ _id: id });
  if (!old) throw new Fail(404, "not_found", "That film was not found.");
  await db.collection("films").deleteOne({ _id: id });
  await touch(db);
  await audit(db, ctx, "film.delete", old.title, { id });
  return {};
}

// ---- brands: one list for the whole site, saved all at once
const isWeb = (v) => /^https:\/\//i.test(v || "");
// a logo is a Drive file (shown through its code) or a web address (shown by the preview frame, so the admin page itself never loads other websites' pictures)
const brandView = (b) => ({ name: b.name || "", logo: b.logo || "", tok: b.logo && !isWeb(b.logo) ? tokenFor(b.logo) : "", logoDark: b.logoDark || "", tokDark: b.logoDark && !isWeb(b.logoDark) ? tokenFor(b.logoDark) : "", url: b.url || "" });

export async function opBrandsGet(ctx) {
  const s = (await ctx.db.collection("settings").findOne({ _id: "site" })) || {};
  return { brands: (Array.isArray(s.brands) ? s.brands : []).map(brandView), updatedAt: iso(s.brandsAt) };
}

export async function opBrandsSave(ctx, b) {
  const { db, user } = ctx;
  const list = validateBrands(b.brands);
  const s = (await db.collection("settings").findOne({ _id: "site" })) || {};
  if (typeof b.base !== "string" || b.base !== iso(s.brandsAt)) throw new Fail(409, "stale", `${(s.brandsBy && s.brandsBy.name) || "Someone"} changed the brands while you were editing. Reload to see their changes.`);
  const now = new Date();
  await db.collection("settings").updateOne({ _id: "site" }, { $set: { brands: list, brandsAt: now, brandsBy: who(user), changedAt: now } }, { upsert: true });
  await audit(db, ctx, "brands.save", `${list.length} brand${list.length === 1 ? "" : "s"}`, { count: list.length });
  return { brands: list.map(brandView), updatedAt: iso(now) };
}
