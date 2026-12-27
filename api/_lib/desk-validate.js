// The Desk (receipts, quotations, back office): everything the browser sends is rebuilt here from a fixed list of fields before it is stored.
// Nothing the browser sends is stored as it came: unknown fields are dropped, text is capped, numbers are real numbers, pictures can only be this
// site's own /m/ addresses, and no key can start with "$" (so a crafted request can never become a database operator).
import { Bad } from "./validate.js";
import { GEAR_ID } from "./validate-site.js";

export const MAX_DOCS = 20000;          // documents kept in total
export const MAX_DOCS_PER_SAVE = 60;    // documents in one save request
export const MAX_LOGS_PER_SAVE = 100;
export const LOG_KEEP_DAYS = 180;       // activity entries tidy themselves away after this
export const DOC_TYPES = ["quotation", "invoice", "receipt", "checklist"];
export const STATUSES = ["Draft", "Sent", "Confirmed", "Released", "Returned", "Completed", "Cancelled"];

const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u2028\u2029\u202A-\u202E\u2066-\u2069]/g;
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const ID = /^[A-Za-z0-9]{3,24}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;
// a picture can only be one of this site's own media addresses (a Drive picture the media handler turns into an image)
const IMG = /^\/m\/m~[\w-]{10,300}(\?w=\d{2,4})?$/;

// text: any string or number, cut to a length, control characters removed. Multi-line text keeps its line breaks.
export function text(v, max, lines = false) {
  if (typeof v === "number" && Number.isFinite(v)) v = String(v);
  if (typeof v !== "string") return "";
  let s = v.normalize("NFC").replace(CTRL, "");
  if (!lines) s = s.replace(/[\r\n\t]+/g, " ");
  else s = s.replace(/\r\n?/g, "\n");
  return s.length > max ? s.slice(0, max) : s;
}
// a number typed into a box (kept as text, like the page does): digits, one sign, dots and commas only
export function numText(v, max = 24) {
  if (typeof v === "number" && Number.isFinite(v)) v = String(v);
  if (typeof v !== "string") return "";
  return v.replace(/[^0-9.,\-]/g, "").slice(0, max);
}
function realNum(v, lim = 1e10) { const n = typeof v === "number" ? v : parseFloat(v); return Number.isFinite(n) && Math.abs(n) <= lim ? n : 0; }
const id = (v) => (typeof v === "string" && ID.test(v) ? v : "");
// a date must be a real calendar day, a time a real clock time
const realDay = (v) => { const d = new Date(v + "T00:00:00Z"); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v; };
const date = (v) => (typeof v === "string" && DATE.test(v) && realDay(v) ? v : "");
const time = (v) => (typeof v === "string" && TIME.test(v) && +v.slice(0, 2) < 24 && +v.slice(3) < 60 ? v : "");
const img = (v) => (typeof v === "string" && IMG.test(v) ? v : "");
const web = (v) => { const s = text(v, 300); return /^https?:\/\/[^\s"'<>]+$/i.test(s) ? s : ""; };
const flag = (v) => v === true;
const oneOf = (v, list, dflt) => (typeof v === "string" && list.includes(v) ? v : dflt);
const list = (v, max, what) => {
  if (v == null) return [];
  if (!Array.isArray(v)) throw new Bad(`${what} is not valid.`);
  if (v.length > max) throw new Bad(`Too many ${what.toLowerCase()} (max ${max}).`);
  return v;
};

export function cleanDoc(d) {
  if (!isObj(d)) throw new Bad("A document is not valid.");
  const did = id(d.id);
  if (!did) throw new Bad("A document has no valid id.");
  const out = {
    div: id(d.div), type: oneOf(d.type, DOC_TYPES, "quotation"), prefix: text(d.prefix, 12), no: text(d.no, 12),
    created: realNum(d.created, 4e12), updated: realNum(d.updated, 4e12),
    date: date(d.date), time: time(d.time), due: date(d.due),
    client: text(d.client, 120), company: text(d.company, 120), contact: text(d.contact, 60), email: text(d.email, 120), address: text(d.address, 240),
    event: text(d.event, 160), eventDate: date(d.eventDate), venue: text(d.venue, 160), start: date(d.start), end: date(d.end), days: numText(d.days, 6), pickup: time(d.pickup), ret: time(d.ret),
    details: list(d.details, 30, "Detail rows").map((r) => ({ l: text(isObj(r) ? r.l : "", 80), v: text(isObj(r) ? r.v : "", 200) })),
    items: list(d.items, 150, "Item lines").map((it) => {
      if (!isObj(it)) throw new Bad("An item line is not valid.");
      return {
        inv: text(it.inv, 24), name: text(it.name, 160), desc: text(it.desc, 600), inc: list(it.inc, 16, "Inclusions").map((x) => text(x, 120)).filter(Boolean),
        img: img(it.img), qty: numText(it.qty, 8), days: numText(it.days, 6), rate: numText(it.rate, 14),
      };
    }),
    discount: numText(d.discount, 14), discountType: oneOf(d.discountType, ["amount", "percent"], "amount"), fee: numText(d.fee, 14), feeLabel: text(d.feeLabel, 60),
    vatOn: flag(d.vatOn), vatRate: numText(d.vatRate, 6), paid: numText(d.paid, 14), deposit: numText(d.deposit, 14), method: text(d.method, 40), ref: text(d.ref, 80),
    notes: text(d.notes, 2000, true), terms: text(d.terms, 6000, true), payInfo: text(d.payInfo, 1200, true), footer: text(d.footer, 300), qrUrl: web(d.qrUrl), qrOn: d.qrOn !== false,
    sigClient: text(d.sigClient, 120), sigBy: text(d.sigBy, 80),
    payments: list(d.payments, 200, "Payments").map((p) => {
      if (!isObj(p)) throw new Bad("A payment is not valid.");
      return { id: id(p.id) || "p" + Math.random().toString(36).slice(2, 9), date: date(p.date), amount: realNum(p.amount, 1e9), method: text(p.method, 40), ref: text(p.ref, 80), note: text(p.note, 200), by: text(p.by, 80) };
    }),
    srcId: id(d.srcId), logged: flag(d.logged), idDoc: text(d.idDoc, 120), idPrint: flag(d.idPrint),
    status: oneOf(d.status, STATUSES, "Draft"), staff: text(d.staff, 80), source: text(d.source, 120), memo: text(d.memo, 2000, true), depRet: flag(d.depRet),
  };
  return { id: did, doc: out };
}

// ---- inventory entries that belong to the Desk itself (add-ons, packages, and the items of a division that is not the website's gear)
function cleanEntry(e) {
  if (!isObj(e)) throw new Bad("An inventory entry is not valid.");
  return { id: id(e.id) || "e" + Math.random().toString(36).slice(2, 9), name: text(e.name, 160), desc: text(e.desc, 600), inc: list(e.inc, 16, "Inclusions").map((x) => text(x, 120)), rate: numText(e.rate, 14), img: img(e.img), stock: numText(e.stock, 8), avail: e.avail !== false };
}

function cleanType(t, fallback) {
  const o = isObj(t) ? t : {};
  const next = Math.floor(realNum(o.next, 1e8));
  return { on: flag(o.on), label: text(o.label, 40) || fallback, prefix: text(o.prefix, 12), next: next >= 1 ? next : 1 };
}

function cleanDivision(v) {
  if (!isObj(v)) throw new Bad("A division is not valid.");
  const dv = isObj(v.defaults) ? v.defaults : {}, bk = isObj(v.back) ? v.back : {}, ty = isObj(v.types) ? v.types : {}, lib = isObj(v.lib) ? v.lib : {};
  const gear = flag(v.gear);
  const digits = Math.floor(realNum(v.digits, 12));
  const out = {
    id: id(v.id), name: text(v.name, 40), sub: text(v.sub, 40), kind: oneOf(v.kind, ["rental", "production"], "rental"), gear, logo: img(v.logo), noSiteLogo: flag(v.noSiteLogo), digits: digits >= 1 ? digits : 4,
    types: {},
    defaults: {
      dueDays: Math.max(0, Math.min(365, Math.floor(realNum(dv.dueDays, 1e4)))), vat: realNum(dv.vat, 100), vatOn: flag(dv.vatOn), sigBy: text(dv.sigBy, 80),
      terms: text(dv.terms, 6000, true), payInfo: text(dv.payInfo, 1200, true), footer: text(dv.footer, 300), qrUrl: web(dv.qrUrl), qrOn: dv.qrOn !== false, notes: text(dv.notes, 2000, true), details: text(dv.details, 1500, true),
    },
    back: { title: text(bk.title, 60), phone: text(bk.phone, 40), seal: text(bk.seal, 60), brand: text(bk.brand, 60), qr: web(bk.qr) },
    lib: {
      items: gear ? [] : list(lib.items, 400, "Items").map(cleanEntry),
      addons: list(lib.addons, 300, "Add-ons").map(cleanEntry),
      packages: list(lib.packages, 200, "Packages").map(cleanEntry),
    },
  };
  if (!out.id) throw new Bad("A division has no valid id.");
  for (const k of DOC_TYPES) out.types[k] = cleanType(ty[k], k[0].toUpperCase() + k.slice(1));
  return out;
}

export function cleanMeta(m) {
  if (!isObj(m)) throw new Bad("The settings are not valid.");
  const divs = list(m.divisions, 8, "Divisions").map(cleanDivision);
  if (!divs.length) throw new Bad("At least one division is needed.");
  const seen = new Set();
  for (const d of divs) { if (seen.has(d.id)) throw new Bad("Two divisions share an id."); seen.add(d.id); }
  let gearSeen = false;
  for (const d of divs) { if (d.gear) { if (gearSeen) d.gear = false; gearSeen = true; } } // only one division mirrors the website's gear
  const team = [];
  for (const n of list(m.team, 40, "Team members")) { const s = text(n, 60).trim(); if (s && !team.includes(s)) team.push(s); }
  const inv = {};
  if (isObj(m.inv)) {
    const keys = Object.keys(m.inv);
    if (keys.length > 600) throw new Bad("Too many inventory notes.");
    for (const k of keys) {
      if (!GEAR_ID.test(k) || !isObj(m.inv[k])) continue;
      const o = m.inv[k], e = {};
      const stock = numText(o.stock, 8), rate = numText(o.rate, 14);
      if (stock !== "") e.stock = stock;
      if (rate !== "") e.rate = rate;
      if (o.avail === false) e.avail = false;
      if (Object.keys(e).length) inv[k] = e;
    }
  }
  return {
    app: { name: text(isObj(m.app) ? m.app.name : "", 40) || "Lumo Desk" },
    team, divisions: divs, inv, lastBackup: realNum(m.lastBackup, 4e12), dv: Math.floor(realNum(m.dv, 1000)) || 3,
  };
}

export function cleanLog(l) {
  if (!isObj(l)) throw new Bad("An activity entry is not valid.");
  const t = realNum(l.t, 4e12) || Date.now();
  return { t, ev: text(l.ev, 24), doc: text(l.doc, 40), div: text(l.div, 40), detail: text(l.detail, 200), by: text(l.by, 80) };
}
