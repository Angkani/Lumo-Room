// The crew page, the rental gear and the top film of the Films page: how they are first imported from the hand-written files,
// and how they become the text the website is built from. The admin and the build both use this, so what you save in the admin is what gets published.
import { randomHex } from "./crypto.js";
import { Bad } from "./validate.js";
import { validateCrew, validateGear, validateRentalSettings, GEAR_ID } from "./validate-site.js";

const ms = (d) => { const t = d instanceof Date ? d.getTime() : new Date(d || 0).getTime(); return Number.isFinite(t) ? t : 0; };
const SEED = { id: "seed", name: "Imported from the content files" };

// ---- crew ------------------------------------------------------------------------------------------------------------------------------
// the hand-written TEAM in src/content/team.js -> what the database stores
export function seedCrew(team, groupPhoto = "") {
  try { return validateCrew({ members: team, groupPhoto }); } catch (e) {
    if (e instanceof Bad) throw new Error("src/content/team.js could not be imported (" + (Object.values(e.fields || {}).join(" ") || e.message) + ")");
    throw e;
  }
}

// stored crew -> the TEAM list the website engine reads (hidden cards are left out; empty values are not written)
export function toTeam(crew) {
  const members = (crew && Array.isArray(crew.members) ? crew.members : []).filter((m) => m && !m.hidden && m.name);
  return members.map((m) => {
    const o = { cam: m.cam || "", name: m.name, nick: m.nick || "", role: m.role || "", rot: m.rot || 0, size: m.size || 100, x: m.x || 0, y: m.y || 0 };
    if (m.png) o.png = m.png;
    if (m.back) o.back = m.back;
    o.quote = m.quote || ""; o.about = m.about || "";
    o.facts = (m.facts || []).map((f) => ({ k: f.k, v: f.v }));
    o.skills = (m.skills || []).slice();
    o.software = (m.software || []).map((s) => (s.icon ? { name: s.name, icon: s.icon } : s.name));
    o.links = (m.links || []).map((l) => (l.icon ? { label: l.label, url: l.url, icon: l.icon } : { label: l.label, url: l.url }));
    o.email = m.email || ""; o.phone = m.phone || "";
    return o;
  });
}

// text that replaces src/content/team.js during the build
export function crewSource(crew) {
  let out = "/* GENERATED at build time from the admin database. Edits here are not kept. */\n";
  out += "var TEAM = " + JSON.stringify(toTeam(crew)) + ";\n";
  out += "if(typeof CONFIG!==\"undefined\")CONFIG.groupPhoto=" + JSON.stringify((crew && crew.groupPhoto) || "") + ";\n";
  return out;
}

// ---- rental gear -----------------------------------------------------------------------------------------------------------------------
export const rentalOf = (s) => {
  const r = (s && s.rental) || {};
  return { catOrder: Array.isArray(r.catOrder) ? r.catOrder : [], showStatus: Array.isArray(r.showStatus) ? r.showStatus : [], catIcons: r.catIcons && typeof r.catIcons === "object" ? r.catIcons : {} };
};

// the hand-written GEAR in src/content/gear.js -> database documents (one per item)
export function seedGear(items, order = []) {
  const now = Date.now(), used = new Set(), out = [];
  (items || []).forEach((g, i) => {
    let v;
    try {
      v = validateGear({
        name: g.name, cat: g.cat, spec: g.spec, desc: g.desc, status: g.status, booked: g.booked === true || g.available === false, until: g.until,
        photos: g.photos || (g.photo ? [g.photo] : []), includes: g.includes || [], specs: g.specs || [], addons: (g.addons || []).filter(Boolean),
      });
    } catch (e) {
      if (e instanceof Bad) throw new Error(`src/content/gear.js: "${g && (g.name || g.id)}" could not be imported (${Object.values(e.fields || {}).join(" ") || e.message})`);
      throw e;
    }
    let id = typeof g.id === "string" && GEAR_ID.test(g.id.toLowerCase()) ? g.id.toLowerCase() : "g" + (i + 1);
    while (used.has(id)) id += "x";
    used.add(id);
    const at = new Date(now - (items.length - i) * 1000);
    out.push({ _id: randomHex(12), id, ...v, order: i, createdAt: at, createdBy: SEED, updatedAt: at, updatedBy: SEED });
  });
  return out;
}

// the order items are shown in: the saved order first, then anything without one
export const gearSorted = (list) => (list || []).slice().sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9) || ms(a.createdAt) - ms(b.createdAt));

// stored item -> the shape the website engine reads (hidden items are left out)
export function toGear(list) {
  const items = gearSorted(list).filter((g) => g && !g.hidden && g.name);
  const ids = new Set(items.map((g) => g.id));
  return items.map((g) => {
    const o = { id: g.id, cat: g.cat, name: g.name, spec: g.spec || "", status: g.status || "", photos: (g.photos || []).slice(), desc: g.desc || "", includes: (g.includes || []).slice(), specs: (g.specs || []).map((s) => ({ k: s.k, v: s.v })), addons: (g.addons || []).filter((a) => ids.has(a)) };
    if (g.booked) { o.booked = true; if (g.until) o.until = g.until; }
    if (g.rate) o.rate = g.rate;
    return o;
  });
}

// text that replaces src/content/gear.js during the build
export function gearSource(list, rental) {
  const r = rentalOf({ rental });
  let out = "/* GENERATED at build time from the admin database. Edits here are not kept. */\n";
  out += "var GEAR = " + JSON.stringify(toGear(list)) + ";\n";
  out += "var GEAR_CAT_ORDER = " + JSON.stringify(r.catOrder) + ";\n";
  out += "var GEAR_SHOW_STATUS = " + JSON.stringify(r.showStatus) + ";\n";
  out += "if(typeof CONFIG!==\"undefined\")CONFIG.rental=Object.assign({},CONFIG.rental,{catIcons:" + JSON.stringify(r.catIcons) + "});\n";
  return out;
}

export { validateRentalSettings };
