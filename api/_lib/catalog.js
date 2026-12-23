// The catalog rules in one place. The admin and the build both use this, so what you see in the admin is what gets published.
import { randomHex } from "./crypto.js";
import { validateProject, Bad, MAX_VIDEOS } from "./validate.js";
import { cropOk, cropText } from "./token.js";
import { seedCrew, seedGear } from "./site-data.js";

export const DEFAULTS = { recentDays: 60, recentMax: 6 };

const num = (v, lo, hi, dflt) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= lo && n <= hi ? n : dflt; };
export const settingsOf = (s) => ({ recentDays: num(s && s.recentDays, 1, 365, DEFAULTS.recentDays), recentMax: num(s && s.recentMax, 1, 12, DEFAULTS.recentMax) });

const ms = (d) => { const t = d instanceof Date ? d.getTime() : new Date(d || 0).getTime(); return Number.isFinite(t) ? t : 0; };
const newest = (a, b) => b.date.localeCompare(a.date) || ms(b.createdAt) - ms(a.createdAt);
// Catalog order: highlights first, then newest delivered first.
const display = (a, b) => (b.highlight ? 1 : 0) - (a.highlight ? 1 : 0) || newest(a, b);

// Which projects are "recent"? "always" ones first, then the automatic ones (inside the day window), newest first, up to the maximum.
export function computeRecent(list, settings, now = Date.now()) {
  const { recentDays, recentMax } = settingsOf(settings);
  const cutoff = new Date(now - recentDays * 86400000).toISOString().slice(0, 10);
  const pub = list.filter((p) => p.status === "published");
  const picked = pub.filter((p) => p.recent === "always").sort(newest).slice(0, recentMax);
  for (const p of pub.filter((x) => (x.recent || "auto") === "auto" && x.date >= cutoff).sort(newest)) {
    if (picked.length >= recentMax) break;
    picked.push(p);
  }
  return picked.sort(newest).map((p) => p.slug);
}

// a cropped photo is handed to the build as "<id>@x,y,w,h"; the build turns that into one scrambled code that also carries the crop
function withCrops(photos, crops) {
  if (!Array.isArray(crops) || !crops.length) return photos;
  const by = new Map();
  for (const c of crops) { const a = c && [c.x, c.y, c.w, c.h]; if (c && typeof c.id === "string" && cropOk(a)) by.set(c.id, a); }
  return photos.map((id) => (by.has(id) ? id + "@" + cropText(by.get(id)) : id));
}

// database record -> the shape the website engine reads
export function toEngine(p, isRecent) {
  const photos = Array.isArray(p.photos) ? p.photos.slice() : [];
  if (p.cover && photos.includes(p.cover)) photos.splice(photos.indexOf(p.cover), 1), photos.unshift(p.cover);
  const out = {
    id: p.slug, title: p.title, cat: p.category, date: p.date,
    tags: p.tags || [], blurb: p.blurb || "", url: p.galleryUrl || "",
    photos: withCrops(photos, p.crops), recent: !!isRecent, badge: p.badge || (p.highlight ? "Highlights" : ""),
  };
  // films: only present when the project has one, so a project without a film is exactly what it was before
  const vids = (Array.isArray(p.videos) ? p.videos : []).filter((v) => v && v.id).slice(0, MAX_VIDEOS);
  if (vids.length) out.videos = vids.map((v) => ({ video: v.id, title: v.title || "", thumb: v.thumb || "", feature: v.feature !== false }));
  return out;
}

// a film that belongs to no project -> the shape the website engine reads
export function toFilm(f) {
  const date = f.date || (f.createdAt ? new Date(ms(f.createdAt)).toISOString().slice(0, 10) : "");
  return { title: f.title, label: f.label || "", video: f.video, thumb: f.thumb || "", date, url: f.link || "" };
}

// brands saved in the admin -> the list the strip reads
export const toBrands = (list) => (Array.isArray(list) ? list : []).filter((b) => b && (b.name || b.logo)).map((b) => ({ name: b.name || "", logo: b.logo || "", logoDark: b.logoDark || "", url: b.url || "" }));

export function buildEngine(list, settings, now = Date.now(), films = []) {
  const pub = list.filter((p) => p.status === "published");
  const recentIds = computeRecent(pub, settings, now);
  const set = new Set(recentIds);
  return {
    projects: pub.slice().sort(display).map((p) => toEngine(p, set.has(p.slug))),
    recentIds,
    films: (films || []).filter((f) => f && f.status !== "draft" && f.video).slice().sort((a, b) => ms(b.createdAt) - ms(a.createdAt)).map(toFilm),
    brands: toBrands(settings && settings.brands),
    // the big film at the top of the Films page: null = nobody chose yet (the hand-written site.js value stays), "" = automatic (newest), else that film's Drive file
    topVideo: settings && settings.filmsTopAt ? settings.filmsTop || "" : null,
  };
}

// text that replaces src/content/projects.js during the build
export function engineSource({ projects, recentIds, films = [], brands = [], topVideo = null }, galleryUrl = "") {
  let out = "/* GENERATED at build time from the admin database. Edits here are not kept. */\n";
  out += "var PROJECTS = " + JSON.stringify(projects) + ";\n";
  out += "var GALLERY_URL = " + JSON.stringify(galleryUrl || "") + ";\n";
  out += "var FILMS = " + JSON.stringify(films) + ";\n";
  // the brand strip: the admin's list wins; with no brands saved there, the hand-written list in site.js stays
  if (brands.length) out += "if(typeof CONFIG!==\"undefined\")CONFIG.brands=Object.assign({},CONFIG.brands,{items:" + JSON.stringify(brands) + "});\n";
  if (topVideo !== null && topVideo !== undefined) out += "if(typeof CONFIG!==\"undefined\")CONFIG.films=Object.assign({},CONFIG.films,{topVideo:" + JSON.stringify(String(topVideo)) + "});\n";
  // only fills the bar's list when src/content/site.js leaves ticker.ids empty (so a hand-written list still wins)
  out += "if(typeof CONFIG!==\"undefined\"&&CONFIG.ticker&&!(CONFIG.ticker.ids&&CONFIG.ticker.ids.length))CONFIG.ticker.ids=" + JSON.stringify(recentIds) + ";\n";
  return out;
}

// ---- first-time import of the projects that were written by hand in src/content/projects.js
export function seedDocs(staticProjects) {
  const now = Date.now();
  const cats = [];
  return staticProjects.map((p, i) => {
    let v;
    try {
      v = validateProject({
        title: p.title, client: "", category: p.cat, date: p.date, tags: p.tags || [], blurb: p.blurb || "",
        galleryUrl: p.url || "", photos: p.photos || [], cover: "", recent: p.recent ? "always" : "auto",
        badge: p.badge || "", highlight: /^highlights?$/i.test(p.badge || ""), status: "published",
        videos: (p.videos || []).map((x) => ({ id: x.video, title: x.title || "", thumb: x.thumb || "", feature: x.feature !== false })),
      }, { knownCategories: cats });
    } catch (e) {
      if (e instanceof Bad) throw new Error(`src/content/projects.js: project "${p.id || p.title}" could not be imported (${Object.values(e.fields || {}).join(" ") || e.message})`);
      throw e;
    }
    cats.push(v.category);
    const at = new Date(now - i * 1000); // keeps the original order when two projects share a date
    return { _id: randomHex(12), slug: String(p.id || "").replace(/[^a-z0-9-]/gi, "").toLowerCase() || "project-" + (i + 1), ...v, createdAt: at, createdBy: { id: "seed", name: "Imported from projects.js" }, updatedAt: at, updatedBy: { id: "seed", name: "Imported from projects.js" } };
  });
}

// ---- used by build.mjs: published projects + films + settings; fills an empty database once from the static file
export async function loadForBuild(db, staticProjects = [], seed = {}) {
  const settings = (await db.collection("settings").findOne({ _id: "site" })) || {};
  if (!settings.seededAt && staticProjects.length && (await db.collection("projects").countDocuments({})) === 0) {
    for (const doc of seedDocs(staticProjects)) {
      try { await db.collection("projects").insertOne(doc); } catch (e) { if (!(e && e.code === 11000)) throw e; }
    }
    await db.collection("settings").updateOne({ _id: "site" }, { $set: { seededAt: new Date(), changedAt: new Date() } }, { upsert: true });
    settings.seededAt = new Date();
  }
  // the crew page and the rental gear: imported once from team.js / gear.js, after that the database is the truth
  if (!settings.crew && !settings.crewSeededAt && seed.team && seed.team.length) {
    try {
      const crew = seedCrew(seed.team, seed.groupPhoto || "");
      const now = new Date();
      await db.collection("settings").updateOne({ _id: "site" }, { $set: { crew, crewAt: now, crewBy: { id: "seed", name: "Imported from team.js" }, crewSeededAt: now, changedAt: now } }, { upsert: true });
      settings.crew = crew; settings.crewSeededAt = now;
    } catch (e) { console.warn("[build] the crew page was not imported into the admin:", String(e && e.message).slice(0, 300)); }
  }
  if (!settings.gearSeededAt && seed.gear && seed.gear.length && (await db.collection("gear").countDocuments({})) === 0) {
    try {
      for (const doc of seedGear(seed.gear)) { try { await db.collection("gear").insertOne(doc); } catch (e) { if (!(e && e.code === 11000)) throw e; } }
      const now = new Date();
      await db.collection("settings").updateOne({ _id: "site" }, { $set: { gearSeededAt: now, changedAt: now } }, { upsert: true });
      settings.gearSeededAt = now;
    } catch (e) { console.warn("[build] the rental gear was not imported into the admin:", String(e && e.message).slice(0, 300)); }
  }
  const projects = await db.collection("projects").find({ status: "published" }).limit(2000).toArray();
  const films = await db.collection("films").find({ status: "published" }).limit(500).toArray();
  const gear = settings.gearSeededAt || (await db.collection("gear").countDocuments({})) > 0 ? await db.collection("gear").find({}).limit(500).toArray() : null;
  return { projects, settings, films, gear, crew: settings.crew || null };
}
