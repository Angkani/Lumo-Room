// Films that belong to no project, and the brands strip. (Films inside a project are edited with the project.)
import { randomHex } from "./crypto.js";
import { audit } from "./guard.js";
import { Fail, Bad, validateFilm, validateBrands, recordId, oneOf, FILM_STATUSES } from "./validate.js";
import { tokenFor, iso, who, touch } from "./project-ops.js";

function view(f) {
  return {
    id: f._id, title: f.title, label: f.label || "", video: f.video, tok: tokenFor(f.video), thumb: f.thumb || "", thumbTok: f.thumb ? tokenFor(f.thumb) : "",
    date: f.date || "", link: f.link || "", status: f.status || "published", createdAt: iso(f.createdAt), updatedAt: iso(f.updatedAt), updatedBy: (f.updatedBy && f.updatedBy.name) || "",
  };
}

export async function opFilmsList(ctx) {
  const list = await ctx.db.collection("films").find({}).sort({ createdAt: -1 }).limit(500).toArray();
  return { films: list.map(view) };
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
const brandView = (b) => ({ name: b.name || "", logo: b.logo || "", tok: b.logo ? tokenFor(b.logo) : "", logoDark: b.logoDark || "", tokDark: b.logoDark ? tokenFor(b.logoDark) : "", url: b.url || "" });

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
