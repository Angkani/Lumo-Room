// Everything that comes from the admin page is checked here BEFORE it goes anywhere near the database.
// Rules: only plain text and numbers get through, lengths are capped, links must be https, and Drive links/IDs are cleaned to bare IDs.
import { driveId, MIN_CROP, GOOGLE_URL } from "./token.js";

export class Bad extends Error {
  constructor(message, field = "", status = 400, fields = null) {
    super(message);
    this.field = field;
    this.status = status;
    this.fields = fields || (field ? { [field]: message } : null);
    this.code = "bad_input";
  }
}

// A problem that should be shown to the person (wrong password, no permission, ...). Everything else becomes a plain "server error".
export class Fail extends Error {
  constructor(status, code, message, extra = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

// control characters and "right-to-left override" tricks are removed from every text
const CTRL = /[\u0000-\u001F\u007F-\u009F\u2028\u2029\u202A-\u202E\u2066-\u2069]/g;

export function clean(v, { max = 200, min = 0, field = "", label = "" } = {}) {
  const name = label || field || "This field";
  if (v == null) v = "";
  if (typeof v !== "string") throw new Bad(`${name} must be text.`, field);
  const s = v.normalize("NFC").replace(CTRL, " ").replace(/\s+/g, " ").trim();
  if (s.length < min) throw new Bad(min === 1 ? `${name} is required.` : `${name} is too short.`, field);
  if (s.length > max) throw new Bad(`${name} is too long (max ${max} characters).`, field);
  return s;
}

export function str(v, field = "value", max = 200) {
  if (typeof v !== "string" || v.length > max) throw new Bad(`Invalid ${field}.`, field);
  return v;
}

export function bool(v) { return v === true; }
export function oneOf(v, list, field) {
  if (typeof v !== "string" || !list.includes(v)) throw new Bad(`Invalid ${field}.`, field);
  return v;
}

const pad = (n) => String(n).padStart(2, "0");
export function normDate(v, field = "date") {
  const m = String(v == null ? "" : v).trim().match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (!m) throw new Bad("Date must look like 2026-10-12 (year-month-day).", field);
  const y = +m[1], mo = +m[2], d = +m[3];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (y < 2000 || y > 2100 || dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) throw new Bad("That date does not exist.", field);
  return `${y}-${pad(mo)}-${pad(d)}`;
}

// https only. "sites.google.com/view/x" (without https://) is accepted and fixed. javascript:, data:, http: etc. are refused.
export function httpsUrl(v, field = "url", label = "Link") {
  const s = clean(v, { max: 500, field, label });
  if (!s) return "";
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^https:\/\//i.test(s)) throw new Bad(`${label} must start with https://`, field);
  let u;
  try { u = new URL(/^https:\/\//i.test(s) ? s : "https://" + s); } catch { throw new Bad(`${label} does not look like a valid link.`, field); }
  if (u.protocol !== "https:" || u.username || u.password || !u.hostname.includes(".")) throw new Bad(`${label} does not look like a valid link.`, field);
  return u.href;
}

export function email(v, field = "email") {
  const s = clean(v, { max: 254, min: 1, field, label: "Email" }).toLowerCase();
  if (!/^[^\s@<>()"',;:\\]{1,64}@[^\s@<>()"',;:\\]{1,189}\.[a-z]{2,24}$/i.test(s)) throw new Bad("That email does not look right.", field);
  return s;
}

export const PHOTO_ID = /^[\w-]{10,80}$/;
export const ID24 = /^[a-f0-9]{24}$/;
export function recordId(v, field = "id") {
  if (typeof v !== "string" || !ID24.test(v)) throw new Bad("Invalid id.", field);
  return v;
}

export function slugify(title) {
  const s = String(title || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/['’`]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48).replace(/-+$/, "");
  return s || "project";
}

// ---- Google Drive links -> bare IDs. Accepts any link shape, bare IDs, or a whole pasted list of them.
export function parseDriveInput(text, maxItems = 200) {
  const out = { files: [], folders: [], rejected: [] };
  const seenF = new Set(), seenD = new Set();
  const parts = String(text == null ? "" : text).slice(0, 40000).split(/[\s,;]+/).filter(Boolean).slice(0, maxItems * 2);
  for (const raw of parts) {
    const p = raw.replace(/^[("'<\[]+|[)"'>\],.]+$/g, "");
    const folder = p.match(/\/folders\/([\w-]{10,80})/);
    if (folder) { if (!seenD.has(folder[1])) { seenD.add(folder[1]); out.folders.push(folder[1]); } continue; }
    const id = driveId(p);
    if (id && PHOTO_ID.test(id)) { if (!seenF.has(id)) { seenF.add(id); out.files.push(id); } }
    else out.rejected.push(raw.slice(0, 60));
  }
  out.files = out.files.slice(0, maxItems);
  return out;
}

// ---- projects
export const STATUSES = ["draft", "published", "archived"];
export const RECENT_MODES = ["auto", "always", "never"];

export function validateProject(input, { knownCategories = [] } = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Bad("Nothing to save.");
  const errors = {};
  const run = (field, fn) => { try { return fn(); } catch (e) { if (e instanceof Bad) { errors[field] = e.message; return undefined; } throw e; } };
  const v = {};

  v.title = run("title", () => clean(input.title, { max: 120, min: 1, field: "title", label: "Title" }));
  v.client = run("client", () => clean(input.client, { max: 120, field: "client", label: "Client" }));
  v.category = run("category", () => {
    const c = clean(input.category, { max: 40, min: 1, field: "category", label: "Category" });
    const hit = knownCategories.find((k) => k.toLowerCase() === c.toLowerCase());
    return hit || c; // same category typed in a different case reuses the spelling that already exists
  });
  v.date = run("date", () => normDate(input.date));

  v.tags = run("tags", () => {
    let list = input.tags == null ? [] : input.tags;
    if (typeof list === "string") list = list.split(",");
    if (!Array.isArray(list) || list.length > 20) throw new Bad("Tags: use up to 8, separated by commas.", "tags");
    const seen = new Set(), out = [];
    for (const t of list) {
      const s = clean(t, { max: 24, field: "tags", label: "Tag" });
      if (s && !seen.has(s.toLowerCase())) { seen.add(s.toLowerCase()); out.push(s); }
    }
    if (out.length > 8) throw new Bad("Use up to 8 tags.", "tags");
    return out;
  });

  v.blurb = run("blurb", () => clean(input.blurb, { max: 600, field: "blurb", label: "Story" }));
  v.galleryUrl = run("galleryUrl", () => httpsUrl(input.galleryUrl, "galleryUrl", "Gallery link"));
  v.badge = run("badge", () => clean(input.badge, { max: 24, field: "badge", label: "Badge" }));
  v.recent = run("recent", () => oneOf(input.recent == null ? "auto" : input.recent, RECENT_MODES, "recent"));
  v.highlight = bool(input.highlight);
  v.status = run("status", () => oneOf(input.status == null ? "draft" : input.status, STATUSES, "status"));

  v.photos = run("photos", () => {
    const list = input.photos == null ? [] : input.photos;
    if (!Array.isArray(list) || list.length > 120) throw new Bad("Too many photos (max 120).", "photos");
    const seen = new Set(), out = [];
    for (const item of list) {
      if (typeof item !== "string") throw new Bad("A photo entry is not valid.", "photos");
      const id = driveId(item.trim()) || (PHOTO_ID.test(item.trim()) ? item.trim() : "");
      if (!id || !PHOTO_ID.test(id)) throw new Bad("One of the photos is not a valid Drive link or ID.", "photos");
      if (!seen.has(id)) { seen.add(id); out.push(id); }
    }
    return out;
  });
  v.cover = run("cover", () => {
    const c = input.cover == null ? "" : input.cover;
    if (typeof c !== "string") throw new Bad("Invalid thumbnail.", "cover");
    if (!c) return "";
    const id = driveId(c.trim()) || c.trim();
    if (!Array.isArray(v.photos) || !v.photos.includes(id)) throw new Bad("The thumbnail must be one of the photos.", "cover");
    return id;
  });

  v.crops = run("crops", () => cropList(input.crops, v.photos));

  v.videos = run("videos", () => videoList(input.videos));

  if (Object.keys(errors).length) throw new Bad("Please fix the highlighted fields.", "", 400, errors);
  return v;
}

// ---- Drive files that are videos or logos: one link or bare ID in, a bare ID out (or "" when optional and empty)
const GOOGLE_HOST = GOOGLE_URL;
export function oneDriveId(v, { field, label, required = false } = {}) {
  if (v == null) v = "";
  if (typeof v !== "string") throw new Bad(`${label} is not valid.`, field);
  const s = v.trim().slice(0, 600);
  if (!s) { if (required) throw new Bad(`${label} is required.`, field); return ""; }
  if (/\/folders\//.test(s)) throw new Bad(`${label}: that is a folder link. Paste the link of one file.`, field);
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s) && !GOOGLE_HOST.test(s)) throw new Bad(`${label} must come from Google Drive (links from YouTube and other sites are not supported).`, field);
  const id = driveId(s) || (PHOTO_ID.test(s) ? s : "");
  if (!id || !PHOTO_ID.test(id)) throw new Bad(`${label} is not a valid Google Drive link or ID.`, field);
  return id;
}

// ---- a brand logo: a Google Drive file (a bare ID comes out) OR a picture on the web (a clean https:// address comes out).
// The website loads a web logo straight from the site that holds it, so it is only a link: nothing is fetched or stored here.
const PRIVATE_HOST = /^(localhost|.*\.(local|localhost|internal|lan|home|corp|test|invalid|example))$/i;
export function webImageUrl(v, { field, label }) {
  let s = String(v).trim();
  if (/^\/\//.test(s)) s = "https:" + s;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = "https://" + s.replace(/^\/+/, "");
  if (/^http:\/\//i.test(s)) s = "https://" + s.slice(7); // the website upgrades these anyway
  let u;
  try { u = new URL(s); } catch { throw new Bad(`${label} does not look like a web address.`, field); }
  if (u.protocol !== "https:") throw new Bad(`${label} must start with https:// . In the browser, right-click the picture and choose “Copy image address”.`, field);
  if (u.username || u.password) throw new Bad(`${label} must not contain a password.`, field);
  const host = u.hostname.toLowerCase();
  if (/\.(png|jpe?g|gif|svg|webp|avif|ico|bmp)$/.test(host)) throw new Bad(`${label} looks like a file name, not a web address. Paste the full address that starts with https:// .`, field);
  if (!host.includes(".") || /^[\d.]+$/.test(host) || host.includes(":") || host.startsWith("[") || host.endsWith(".") || PRIVATE_HOST.test(host)) throw new Bad(`${label} must be a public website address.`, field);
  if (u.port && u.port !== "443") throw new Bad(`${label} must be a normal https:// address (no port number).`, field);
  u.hash = "";
  if (u.href.length > 500) throw new Bad(`${label} is too long. Use a shorter address of the same picture.`, field);
  return u.href;
}
export function logoRef(v, { field, label } = {}) {
  if (v == null) return "";
  if (typeof v !== "string") throw new Bad(`${label} is not valid.`, field);
  const s = v.trim();
  if (!s) return "";
  if (/^(data|blob|javascript|file|ftp|about|chrome|view-source):/i.test(s)) throw new Bad(`${label}: that kind of address cannot be used. Right-click the picture and choose “Copy image address” (it should start with https://), or put the logo in Google Drive.`, field);
  if (/\/folders\//.test(s)) throw new Bad(`${label}: that is a folder link. Paste the link of one file.`, field);
  // "www.acme.com/d/abcdefghij/logo.png" (no https://) is a web address, not a Drive link
  const bareWeb = !/^[a-z][a-z0-9+.-]*:\/\//i.test(s) && /^(\/\/)?[\w-]+(\.[\w-]+)+(:\d+)?(\/|\?|$)/.test(s) && !/^(\/\/)?([\w-]+\.)*(google\.com|googleusercontent\.com)(\/|\?|$)/i.test(s);
  if (!bareWeb && (driveId(s) || PHOTO_ID.test(s))) return oneDriveId(s, { field, label });
  if (GOOGLE_URL.test(s) && /drive\.google\.com|docs\.google\.com/i.test(s)) return oneDriveId(s, { field, label }); // a Drive link we cannot read: say so clearly
  if (/\s/.test(s)) throw new Bad(`${label} is not a Drive link or a web address of a picture.`, field);
  return webImageUrl(s, { field, label });
}

// Crops: [{ id (one of the project's photos), x, y, w, h }], each number a fraction (0 to 1) of the whole picture. Nothing is changed in Drive.
const r4 = (n) => Math.round(n * 10000) / 10000;
export function cropList(input, photos) {
  const list = input == null ? [] : input;
  if (!Array.isArray(list) || list.length > 120) throw new Bad("Too many crops.", "crops");
  const have = new Set(Array.isArray(photos) ? photos : []);
  const seen = new Set(), out = [];
  for (const c of list) {
    if (!c || typeof c !== "object" || Array.isArray(c)) throw new Bad("A crop is not valid.", "crops");
    if (typeof c.id !== "string") throw new Bad("A crop is missing its photo.", "crops");
    const id = driveId(c.id.trim()) || c.id.trim();
    for (const k of ["x", "y", "w", "h"]) if (typeof c[k] !== "number" || !Number.isFinite(c[k]) || c[k] < 0 || c[k] > 1) throw new Bad("A crop has a number outside the picture.", "crops");
    if (!have.has(id)) continue; // the photo was removed meanwhile: its crop goes with it
    if (seen.has(id)) throw new Bad("A photo has two crops.", "crops");
    seen.add(id);
    let x = r4(c.x), y = r4(c.y), w = r4(c.w), h = r4(c.h);
    if (x + w > 1) w = r4(1 - x);
    if (y + h > 1) h = r4(1 - y);
    if (w < MIN_CROP || h < MIN_CROP) throw new Bad("A crop is too small. Make the cropped area bigger.", "crops");
    if (x <= 0.002 && y <= 0.002 && w >= 0.996 && h >= 0.996) continue; // that is the whole picture: no crop
    out.push({ id, x, y, w, h });
  }
  return out;
}

// any number of films per project:  [{ id (the Drive video), title, thumb (a Drive photo, optional), feature }]
export const MAX_VIDEOS = 30; // a generous ceiling so one bad request cannot bloat the record
export function videoList(input) {
  const list = input == null ? [] : input;
  if (!Array.isArray(list) || list.length > MAX_VIDEOS) throw new Bad(`A project can have up to ${MAX_VIDEOS} films.`, "videos");
  const seen = new Set(), out = [];
  for (const item of list) {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Bad("A film entry is not valid.", "videos");
    const id = oneDriveId(item.id != null ? item.id : item.video, { field: "videos", label: "Film link", required: true });
    if (seen.has(id)) throw new Bad("The same film is listed twice.", "videos");
    seen.add(id);
    out.push({
      id,
      title: clean(item.title, { max: 80, field: "videos", label: "Film name" }),
      thumb: oneDriveId(item.thumb, { field: "videos", label: "Film thumbnail" }),
      feature: item.feature !== false,
    });
  }
  return out;
}

// ---- standalone films (they belong to no project; they appear on the Featured films strip and page)
export const FILM_STATUSES = ["draft", "published"];
export function validateFilm(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Bad("Nothing to save.");
  const errors = {};
  const run = (field, fn) => { try { return fn(); } catch (e) { if (e instanceof Bad) { errors[field] = e.message; return undefined; } throw e; } };
  const v = {};
  v.title = run("title", () => clean(input.title, { max: 100, min: 1, field: "title", label: "Film name" }));
  v.label = run("label", () => clean(input.label, { max: 80, field: "label", label: "Small line" }));
  v.video = run("video", () => oneDriveId(input.video, { field: "video", label: "Film link", required: true }));
  v.thumb = run("thumb", () => oneDriveId(input.thumb, { field: "thumb", label: "Thumbnail" }));
  v.date = run("date", () => (input.date == null || String(input.date).trim() === "" ? "" : normDate(input.date)));
  v.link = run("link", () => httpsUrl(input.link, "link", "Link"));
  v.status = run("status", () => oneOf(input.status == null ? "published" : input.status, FILM_STATUSES, "status"));
  if (Object.keys(errors).length) throw new Bad("Please fix the highlighted fields.", "", 400, errors);
  return v;
}

// ---- brands (the rolling logo strip above the footer): the whole list is saved at once
export const MAX_BRANDS = 40;
export function validateBrands(input) {
  const list = input == null ? [] : input;
  if (!Array.isArray(list) || list.length > MAX_BRANDS) throw new Bad(`Up to ${MAX_BRANDS} brands.`, "brands");
  const errors = {}, out = [];
  list.forEach((b, i) => {
    const key = "brand" + i;
    try {
      if (!b || typeof b !== "object" || Array.isArray(b)) throw new Bad("This brand is not valid.", key);
      const name = clean(b.name, { max: 60, field: key, label: "Brand name" });
      const logo = logoRef(b.logo, { field: key, label: "Logo" });
      const logoDark = logoRef(b.logoDark, { field: key, label: "Dark-mode logo" });
      if (!name && !logo) throw new Bad("Give each brand a name or a logo.", key);
      if (logoDark && !logo) throw new Bad("Add the normal logo too, the dark one is an extra.", key);
      out.push({ name, logo, logoDark, url: httpsUrl(b.url, key, "Brand link") });
    } catch (e) { if (e instanceof Bad) errors[key] = e.message; else throw e; }
  });
  if (Object.keys(errors).length) throw new Bad("Please fix the highlighted brands.", "", 400, errors);
  return out;
}

// ---- passwords
const BANNED = ["password", "passw0rd", "123456", "qwerty", "letmein", "iloveyou", "welcome", "admin", "lumo", "abcdef", "asdfgh", "malabon"];
export function checkPassword(pw, { email: em = "", name = "" } = {}) {
  if (typeof pw !== "string") throw new Bad("Password must be text.", "password");
  if (pw.length < 12) throw new Bad("Password must be at least 12 characters. A short sentence works great.", "password");
  if (pw.length > 200) throw new Bad("Password is too long.", "password");
  const low = pw.toLowerCase();
  if (/^(.)\1+$/.test(pw) || /^\d+$/.test(pw)) throw new Bad("That password is too easy to guess.", "password");
  if (BANNED.some((b) => low.includes(b))) throw new Bad("That password is too easy to guess (avoid words like password, admin, qwerty, lumo).", "password");
  const local = String(em).split("@")[0].toLowerCase();
  if (local.length >= 3 && low.includes(local)) throw new Bad("Do not use your email name inside your password.", "password");
  for (const part of String(name).toLowerCase().split(/\s+/)) if (part.length >= 4 && low.includes(part)) throw new Bad("Do not use your name inside your password.", "password");
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  if (classes < 2 && pw.length < 20) throw new Bad("Mix in capital letters, numbers or symbols, or make it a longer sentence.", "password");
  return pw;
}
