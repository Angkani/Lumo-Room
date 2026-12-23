// The "Behind the Lens" (crew) page. The whole page is saved at once, like the brands. Everything is text and links: no pictures are stored.
import { audit } from "./guard.js";
import { Fail } from "./validate.js";
import { validateCrew } from "./validate-site.js";
import { tokenFor, iso, who } from "./project-ops.js";

const isWeb = (v) => /^https:\/\//i.test(v || "");
// a picture the admin can show: a Drive file through its scrambled code, a web picture through the safe preview frame (the browser gets the address)
const tokOf = (ref) => (!ref || ref === "none" || isWeb(ref) ? "" : tokenFor(ref));

const memberView = (m) => ({
  name: m.name || "", nick: m.nick || "", role: m.role || "", cam: m.cam || "", quote: m.quote || "", about: m.about || "",
  rot: m.rot || 0, size: m.size || 100, x: m.x || 0, y: m.y || 0,
  png: m.png || "", pngTok: tokOf(m.png), back: m.back || "", backTok: tokOf(m.back),
  facts: (m.facts || []).map((f) => ({ k: f.k, v: f.v })), skills: (m.skills || []).slice(),
  software: (m.software || []).map((s) => ({ name: s.name, icon: s.icon || "", tok: tokOf(s.icon) })),
  links: (m.links || []).map((l) => ({ label: l.label, url: l.url, icon: l.icon || "", tok: tokOf(l.icon) })),
  email: m.email || "", phone: m.phone || "", hidden: !!m.hidden,
});
const crewView = (c) => ({ members: (c.members || []).map(memberView), groupPhoto: c.groupPhoto || "", groupTok: tokOf(c.groupPhoto) });

export async function opCrewGet(ctx) {
  const s = (await ctx.db.collection("settings").findOne({ _id: "site" })) || {};
  // crew is null until the first build has imported the hand-written team.js (or until it is saved here)
  return { crew: s.crew ? crewView(s.crew) : null, updatedAt: iso(s.crewAt), updatedBy: (s.crewBy && s.crewBy.name) || "" };
}

export async function opCrewSave(ctx, b) {
  const { db, user } = ctx;
  const crew = validateCrew(b.crew);
  const s = (await db.collection("settings").findOne({ _id: "site" })) || {};
  if (typeof b.base !== "string" || b.base !== iso(s.crewAt)) throw new Fail(409, "stale", `${(s.crewBy && s.crewBy.name) || "Someone"} changed the crew page while you were editing. Reload to see their changes.`);
  const now = new Date();
  await db.collection("settings").updateOne({ _id: "site" }, { $set: { crew, crewAt: now, crewBy: who(user), changedAt: now } }, { upsert: true });
  await audit(db, ctx, "crew.save", `${crew.members.length} crew card${crew.members.length === 1 ? "" : "s"}`, { count: crew.members.length });
  return { crew: crewView(crew), updatedAt: iso(now), updatedBy: user.name };
}

