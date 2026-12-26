// The admin's Home page: one small request that says where the studio stands (what is waiting, what changed lately, what is not set up yet).
// Counts and short lists only, no photos and no private details. It reads the same data the other pages read, once, when Home opens.
import { deskOn } from "./desk-access.js";

const iso = (d) => (d ? new Date(d).toISOString() : "");
const when = (p) => new Date(p.updatedAt || p.createdAt || 0).getTime();
const mini = (p) => ({ id: p._id, title: p.title || "Untitled" });

export async function opHomeGet(ctx) {
  const { db, user } = ctx;
  const owner = user.role === "owner";
  const [projects, films, gear, settings, audit, people] = await Promise.all([
    db.collection("projects").find({}, { projection: { title: 1, status: 1, updatedAt: 1, createdAt: 1, updatedBy: 1, photos: 1, videos: 1 } }).limit(1000).toArray(),
    db.collection("films").find({}, { projection: { title: 1, status: 1, updatedAt: 1, createdAt: 1 } }).limit(500).toArray(),
    db.collection("gear").countDocuments({}),
    db.collection("settings").findOne({ _id: "site" }),
    db.collection("audit").find({}).sort({ at: -1 }).limit(6).toArray(),
    owner ? db.collection("users").countDocuments({ disabled: { $ne: true } }) : Promise.resolve(null),
  ]);
  const s = settings || {};
  const byNew = (a, b) => when(b) - when(a);
  const proj = { published: 0, draft: 0, archived: 0 };
  for (const p of projects) if (p.status in proj) proj[p.status]++;
  const published = projects.filter((p) => p.status === "published");
  const filmCount = { published: films.filter((f) => f.status === "published").length, draft: films.filter((f) => f.status === "draft").length, inProjects: published.reduce((n, p) => n + (p.videos || []).length, 0) };
  return {
    counts: {
      projects: proj, films: filmCount, gear,
      brands: Array.isArray(s.brands) ? s.brands.length : 0,
      crew: s.crew && Array.isArray(s.crew.members) ? s.crew.members.filter((m) => m && !m.hidden).length : 0,
      team: people,
    },
    drafts: projects.filter((p) => p.status === "draft").sort(byNew).slice(0, 5).map(mini),
    draftFilms: films.filter((f) => f.status === "draft").sort(byNew).slice(0, 5).map(mini),
    noPhotos: published.filter((p) => !(p.photos || []).length).slice(0, 5).map(mini),
    recent: [...projects].sort(byNew).slice(0, 6).map((p) => ({ ...mini(p), status: p.status, at: iso(p.updatedAt || p.createdAt), by: (p.updatedBy && p.updatedBy.name) || "" })),
    activity: audit.map((r) => ({ at: iso(r.at), actor: r.actor ? r.actor.name || r.actor.email || "" : "", action: r.action, target: /@/.test(r.target || "") ? "" : String(r.target || "").slice(0, 120) })), // an email address is never shown on Home
    everPublished: !!s.lastPublishAt,
    desk: deskOn(user),
  };
}
