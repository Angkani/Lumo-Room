// Checks for the "Behind the Lens" (crew) page and the Rental gear, before anything reaches the database.
// Pictures and icons are only ever LINKS: a Google Drive file (kept as a bare ID, shown through its scrambled code) or a picture on the web (kept as a clean
// https:// address). Nothing is uploaded or stored here, so the database stays tiny.
import { clean, httpsUrl, logoRef, email, Bad } from "./validate.js";

// ---- small helpers -----------------------------------------------------------------------------------------------------------------
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
function num(v, { lo, hi, dflt, field, label, step = 0.1 }) {
  if (v == null || v === "") return dflt;
  const n = typeof v === "string" ? Number(v.trim().replace(",", ".")) : v;
  if (typeof n !== "number" || !Number.isFinite(n)) throw new Bad(`${label} must be a number.`, field);
  if (n < lo || n > hi) throw new Bad(`${label} must be between ${lo} and ${hi}.`, field);
  return step >= 1 ? Math.round(n) : n;
}
const r1 = (n) => Math.round(n * 10) / 10;
// a list of short texts (tags, "what is included"): trimmed, empty ones dropped, repeats dropped
function textList(input, { max, each, field, label }) {
  let list = input == null ? [] : input;
  if (typeof list === "string") list = list.split(/[\n,]/);
  if (!Array.isArray(list) || list.length > max * 3) throw new Bad(`${label}: up to ${max}.`, field);
  const seen = new Set(), out = [];
  for (const t of list) {
    const s = clean(t, { max: each, field, label });
    if (s && !seen.has(s.toLowerCase())) { seen.add(s.toLowerCase()); out.push(s); }
  }
  if (out.length > max) throw new Bad(`${label}: up to ${max}.`, field);
  return out;
}
// label/value pairs
function pairList(input, { max, kMax, vMax, field, label }) {
  const list = input == null ? [] : input;
  if (!Array.isArray(list) || list.length > max * 2) throw new Bad(`${label}: up to ${max}.`, field);
  const out = [];
  for (const p of list) {
    if (!isObj(p)) throw new Bad(`${label} has an entry that is not valid.`, field);
    const k = clean(p.k, { max: kMax, field, label }), v = clean(p.v, { max: vMax, field, label });
    if (k || v) out.push({ k, v });
  }
  if (out.length > max) throw new Bad(`${label}: up to ${max}.`, field);
  return out;
}

// A picture (Drive link or web address) -> bare Drive ID or clean https address; empty stays empty.
export const picRef = (v, field, label) => logoRef(v, { field, label });
// An icon: "" = the automatic one, "none" = no icon at all, anything else = a picture (Drive or web).
export function iconRef(v, field, label) {
  if (v == null) return "";
  if (typeof v !== "string") throw new Bad(`${label} is not valid.`, field);
  const s = v.trim();
  if (!s) return "";
  if (/^none$/i.test(s)) return "none";
  return picRef(s, field, label);
}

// ---- crew ----------------------------------------------------------------------------------------------------------------------------
export const MAX_CREW = 12;
const PHONE = /^[+\d][\d\s().+-]{3,29}$/;

function member(m, p) {
  if (!isObj(m)) throw new Bad("This crew card is not valid.", p);
  const errors = {};
  const run = (name, fn) => { try { return fn(); } catch (e) { if (e instanceof Bad) { errors[`${p}.${name}`] = e.message; return undefined; } throw e; } };
  const f = (name) => `${p}.${name}`;
  const v = {};
  v.name = run("name", () => clean(m.name, { max: 40, min: 1, field: f("name"), label: "Name" }));
  v.nick = run("nick", () => clean(m.nick, { max: 30, field: f("nick"), label: "Nickname" }));
  v.role = run("role", () => clean(m.role, { max: 90, field: f("role"), label: "Role" }));
  v.cam = run("cam", () => clean(m.cam, { max: 20, field: f("cam"), label: "Camera tag" }));
  v.quote = run("quote", () => clean(m.quote, { max: 220, field: f("quote"), label: "Quote" }));
  v.about = run("about", () => clean(m.about, { max: 1200, field: f("about"), label: "About" }));
  v.rot = run("rot", () => r1(num(m.rot, { lo: -20, hi: 20, dflt: 0, field: f("rot"), label: "Tilt" })));
  v.size = run("size", () => Math.round(num(m.size, { lo: 30, hi: 220, dflt: 100, field: f("size"), label: "Size", step: 1 })));
  v.x = run("x", () => r1(num(m.x, { lo: -60, hi: 60, dflt: 0, field: f("x"), label: "Left / right" })));
  v.y = run("y", () => r1(num(m.y, { lo: -60, hi: 60, dflt: 0, field: f("y"), label: "Up / down" })));
  v.png = run("png", () => picRef(m.png, f("png"), "Cut-out photo"));
  v.back = run("back", () => picRef(m.back, f("back"), "Backdrop photo"));
  v.facts = run("facts", () => pairList(m.facts, { max: 6, kMax: 40, vMax: 120, field: f("facts"), label: "Quick facts" }));
  v.skills = run("skills", () => textList(m.skills, { max: 10, each: 30, field: f("skills"), label: "Skills" }));
  v.software = run("software", () => {
    const list = m.software == null ? [] : m.software;
    if (!Array.isArray(list) || list.length > 24) throw new Bad("Software: up to 12.", f("software"));
    const out = [], seen = new Set();
    for (const s of list) {
      const it = typeof s === "string" ? { name: s, icon: "" } : s;
      if (!isObj(it)) throw new Bad("A software entry is not valid.", f("software"));
      const name = clean(it.name, { max: 40, field: f("software"), label: "Software name" });
      if (!name) continue;
      if (seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      out.push({ name, icon: iconRef(it.icon, f("software"), `Icon of ${name}`) });
    }
    if (out.length > 12) throw new Bad("Software: up to 12.", f("software"));
    return out;
  });
  v.links = run("links", () => {
    const list = m.links == null ? [] : m.links;
    if (!Array.isArray(list) || list.length > 16) throw new Bad("Links: up to 8.", f("links"));
    const out = [];
    for (const l of list) {
      if (!isObj(l)) throw new Bad("A link is not valid.", f("links"));
      const label = clean(l.label, { max: 30, field: f("links"), label: "Link name" });
      const url = httpsUrl(l.url, f("links"), `Link “${label || "?"}”`);
      if (!label && !url) continue;
      if (!label) throw new Bad("Give each link a name (Instagram, Portfolio…).", f("links"));
      out.push({ label, url, icon: iconRef(l.icon, f("links"), `Icon of ${label}`) });
    }
    if (out.length > 8) throw new Bad("Links: up to 8.", f("links"));
    return out;
  });
  v.email = run("email", () => (m.email == null || String(m.email).trim() === "" ? "" : email(m.email, f("email"))));
  v.phone = run("phone", () => {
    const s = clean(m.phone, { max: 30, field: f("phone"), label: "Phone" });
    if (s && !PHONE.test(s)) throw new Bad("Phone: use digits, spaces, + and dashes only.", f("phone"));
    return s;
  });
  v.hidden = m.hidden === true;
  if (Object.keys(errors).length) throw new Bad("Please fix the highlighted fields.", "", 400, errors);
  return v;
}

// the whole crew page: { members: [...], groupPhoto }
export function validateCrew(input) {
  if (!isObj(input)) throw new Bad("Nothing to save.");
  const list = input.members == null ? [] : input.members;
  if (!Array.isArray(list) || list.length > MAX_CREW) throw new Bad(`Up to ${MAX_CREW} crew cards.`, "members");
  const errors = {}, out = [];
  list.forEach((m, i) => {
    try { out.push(member(m, "m" + i)); } catch (e) { if (e instanceof Bad) Object.assign(errors, e.fields || { ["m" + i]: e.message }); else throw e; }
  });
  let groupPhoto = "";
  try { groupPhoto = picRef(input.groupPhoto, "groupPhoto", "Group photo"); } catch (e) { if (e instanceof Bad) errors.groupPhoto = e.message; else throw e; }
  if (Object.keys(errors).length) throw new Bad("Please fix the highlighted fields.", "", 400, errors);
  return { members: out, groupPhoto };
}

// ---- rental gear ---------------------------------------------------------------------------------------------------------------------
export const GEAR_ICONS = ["camera", "lens", "light", "flash", "audio", "support", "drone", "power", "trigger", "umbrella", "prop", "box"];
export const MAX_GEAR = 400;
export const GEAR_ID = /^[a-z0-9][a-z0-9-]{0,23}$/;

export function validateGear(input) {
  if (!isObj(input)) throw new Bad("Nothing to save.");
  const errors = {};
  const run = (field, fn) => { try { return fn(); } catch (e) { if (e instanceof Bad) { errors[field] = e.message; return undefined; } throw e; } };
  const v = {};
  v.name = run("name", () => clean(input.name, { max: 80, min: 1, field: "name", label: "Name" }));
  v.cat = run("cat", () => clean(input.cat, { max: 40, min: 1, field: "cat", label: "Category" }));
  v.spec = run("spec", () => clean(input.spec, { max: 200, field: "spec", label: "Short line" }));
  v.desc = run("desc", () => clean(input.desc, { max: 900, field: "desc", label: "Description" }));
  v.rate = run("rate", () => clean(input.rate, { max: 60, field: "rate", label: "Rate" }));
  v.status = run("status", () => clean(input.status, { max: 24, field: "status", label: "Label" }).toLowerCase());
  v.booked = input.booked === true;
  v.until = run("until", () => clean(input.until, { max: 30, field: "until", label: "Back on" }));
  v.hidden = input.hidden === true;
  v.photos = run("photos", () => {
    const list = input.photos == null ? [] : input.photos;
    if (!Array.isArray(list) || list.length > 12) throw new Bad("Up to 12 photos per item.", "photos");
    const seen = new Set(), out = [];
    for (const p of list) {
      if (typeof p !== "string") throw new Bad("A photo entry is not valid.", "photos");
      if (!p.trim()) continue;
      const r = picRef(p, "photos", "Photo");
      if (r && !seen.has(r)) { seen.add(r); out.push(r); }
    }
    return out;
  });
  v.includes = run("includes", () => textList(input.includes, { max: 14, each: 80, field: "includes", label: "What is included" }));
  v.specs = run("specs", () => pairList(input.specs, { max: 12, kMax: 40, vMax: 100, field: "specs", label: "Specs" }));
  v.addons = run("addons", () => {
    const list = input.addons == null ? [] : input.addons;
    if (!Array.isArray(list) || list.length > 16) throw new Bad("Up to 8 add-ons.", "addons");
    const out = [];
    for (const a of list) {
      if (typeof a !== "string" || !GEAR_ID.test(a)) throw new Bad("An add-on is not valid.", "addons");
      if (!out.includes(a)) out.push(a);
    }
    if (out.length > 8) throw new Bad("Up to 8 add-ons.", "addons");
    return out;
  });
  if (v.until && !v.booked) v.until = ""; // "back on" only means something while the item is booked
  if (Object.keys(errors).length) throw new Bad("Please fix the highlighted fields.", "", 400, errors);
  return v;
}

// rental page settings: the order of the category buttons, which labels are shown, and a glyph per category
export function validateRentalSettings(input) {
  if (!isObj(input)) throw new Bad("Nothing to save.");
  const catOrder = textList(input.catOrder, { max: 40, each: 40, field: "catOrder", label: "Category order" });
  const showStatus = textList(input.showStatus, { max: 12, each: 24, field: "showStatus", label: "Labels shown" }).map((s) => s.toLowerCase());
  const icons = {};
  if (input.catIcons != null) {
    if (!isObj(input.catIcons) || Object.keys(input.catIcons).length > 60) throw new Bad("Category icons are not valid.", "catIcons");
    for (const [k, val] of Object.entries(input.catIcons)) {
      const name = clean(k, { max: 40, field: "catIcons", label: "Category" });
      if (!name) continue;
      if (val === "" || val == null || val === "auto") continue;
      if (typeof val !== "string" || !GEAR_ICONS.includes(val)) throw new Bad(`Pick one of the listed icons for “${name}”.`, "catIcons");
      icons[name] = val;
    }
  }
  return { catOrder, showStatus, catIcons: icons };
}
