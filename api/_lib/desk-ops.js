// The Desk (receipts, quotations, payments, back office). Owners have all of it; editors whose "Desk access" switch is on (the default) get a limited version.
// The Desk page talks to the same single door as the admin (POST /api/admin), so it gets the same checks: same-site, signed in, CSRF token, then the role.
//
// What "limited" means (enforced HERE on the server, the page only hides the buttons):
//   an editor CAN   open the Desk, make and edit documents, add the website's gear to them, record payments, print.
//   an editor can NOT  delete documents, change the settings / inventory / numbering, read the activity log, send pictures, back up, restore or wipe.
//   Everything an editor does is stamped with their own account name in the activity log, whatever the browser says.
//
// How little it asks of the database (free tier friendly):
//   • opening the Desk = 1 read of the settings, 1 read of the documents, 1 read of the gear list (all in one request, in parallel). No polling, ever.
//   • editing = the page waits until you stop typing (about 2 seconds), then sends ONLY the documents that changed, in one request.
//   • every document is ONE small record (payments are inside it); pictures are links, never files; the activity log tidies itself away after 180 days.
//   • the website's gear is never copied: the Desk reads it where it already lives (the Rental page), and keeps only your stock / rate notes.
import { randomHex } from "./crypto.js";
import { audit } from "./guard.js";
import { Fail, Bad, oneOf } from "./validate.js";
import { oneDriveId } from "./validate.js";
import { MAX_GEAR } from "./validate-site.js";
import { gearSorted } from "./site-data.js";
import { tokenFor } from "./project-ops.js";
import { cleanDoc, cleanMeta, cleanLog, MAX_DOCS, MAX_DOCS_PER_SAVE, MAX_LOGS_PER_SAVE, LOG_KEEP_DAYS } from "./desk-validate.js";
import { deskAccess } from "./desk-access.js";
import { readFileSync } from "node:fs";

const META = "meta";
const num = (v) => (Number.isInteger(v) && v >= 0 && v < 1e9 ? v : 0);

// the site logo, if the build could work it out (api/_desk/brand.json). Missing file = the Desk simply shows its own small mark.
let brandCache;
function brand() {
  if (brandCache !== undefined) return brandCache;
  try { brandCache = JSON.parse(readFileSync(new URL("../_desk/brand.json", import.meta.url), "utf8")); } catch { brandCache = {}; }
  return brandCache;
}

// website gear -> what the Desk needs to know about each item (small: no photos, only the first picture's code)
function gearView(g) {
  const first = (g.photos || []).find((p) => typeof p === "string" && !/^https:\/\//i.test(p));
  const tok = first ? tokenFor(first) : "";
  return { id: g.id, name: g.name, cat: g.cat || "", spec: g.spec || "", rate: g.rate || "", inc: (g.includes || []).slice(0, 14), tok, hidden: !!g.hidden };
}

const docView = (d) => { const { _id, ...rest } = d; return { id: _id, ...rest }; };

export async function opDeskLoad(ctx) {
  const { db } = ctx;
  const role = deskAccess(ctx.user);
  const [meta, docs, gear, people] = await Promise.all([
    db.collection("desk").findOne({ _id: META }),
    db.collection("deskdocs").find({}).limit(MAX_DOCS + 1).toArray(),
    db.collection("gear").find({}).limit(MAX_GEAR + 50).toArray(),
    // the team accounts that can use the Desk: the "Working as" list fills itself from these (names only, a tiny read)
    db.collection("users").find({ disabled: { $ne: true } }, { projection: { name: 1, role: 1, desk: 1, disabled: 1 } }).limit(200).toArray(),
  ]);
  await audit(db, ctx, "desk.open", "", { docs: docs.length, as: role });
  const team = [...new Set(people.filter((p) => deskAccess(p)).map((p) => String(p.name || "").trim().slice(0, 80)).filter(Boolean))].sort((a, b) => a.localeCompare(b)).slice(0, 60);
  const b = brand();
  return {
    meta: meta ? (({ _id, updatedAt, ...m }) => m)(meta) : null,
    docs: docs.slice(0, MAX_DOCS).map(docView),
    truncated: docs.length > MAX_DOCS,
    gear: gearSorted(gear).map(gearView),
    brand: { logo: b.logo || "", dark: b.dark || "", mono: !!b.mono, fav: b.fav || "" },
    user: ctx.user.name,
    role, // "owner" or "staff"
    me: ctx.user.name,
    team,
    now: Date.now(),
  };
}

// writes one record only if nobody else changed it since the browser loaded it (rev = how many times it was saved)
async function writeOne(col, key, base, fields) {
  if (base === 0) {
    try { await col.insertOne({ _id: key, rev: 1, ...fields }); return { rev: 1 }; } catch (e) { if (e && e.code === 11000) return { conflict: true }; throw e; }
  }
  const r = await col.updateOne({ _id: key, rev: base }, { $set: fields, $inc: { rev: 1 } });
  return r.matchedCount ? { rev: base + 1 } : { conflict: true };
}

export async function opDeskSave(ctx, b) {
  const { db } = ctx;
  const staff = deskAccess(ctx.user) === "staff";
  // editors may add and edit documents, nothing else: no settings / inventory / numbering, no deleting
  if (staff && (b.meta || (Array.isArray(b.del) && b.del.length))) {
    await audit(db, ctx, "denied", "desk.save", { why: b.meta ? "settings" : "delete" });
    throw new Fail(403, "role", "Only an owner can change the settings or delete documents.");
  }
  const out = { docs: {}, conflicts: { docs: {}, meta: null }, deleted: [], renumbered: {} };
  const docsIn = b.docs == null ? [] : b.docs;
  if (!Array.isArray(docsIn) || docsIn.length > MAX_DOCS_PER_SAVE) throw new Bad(`Too many documents in one save (max ${MAX_DOCS_PER_SAVE}).`);
  const delIn = b.del == null ? [] : b.del;
  if (!Array.isArray(delIn) || delIn.length > 200 || !delIn.every((x) => typeof x === "string" && /^[A-Za-z0-9]{3,24}$/.test(x))) throw new Bad("The delete list is not valid.");
  const logsIn = b.logs == null ? [] : b.logs;
  if (!Array.isArray(logsIn) || logsIn.length > MAX_LOGS_PER_SAVE) throw new Bad("Too many activity entries in one save.");

  // check everything BEFORE writing anything, so a bad request changes nothing
  const cleanDocs = docsIn.map((x) => {
    if (!x || typeof x !== "object") throw new Bad("A document is not valid.");
    const c = cleanDoc(x.doc);
    return { ...c, base: num(x.rev) };
  });
  const meta = b.meta ? { base: num(b.meta.rev), data: cleanMeta(b.meta.data) } : null;
  const logs = logsIn.map((l) => { const c = cleanLog(l); return staff ? { ...c, by: String(ctx.user.name || "").slice(0, 80) } : c; });

  const dcol = db.collection("deskdocs");
  if (cleanDocs.some((x) => x.base === 0) && (await dcol.countDocuments({})) >= MAX_DOCS) throw new Fail(400, "limit", `The Desk holds up to ${MAX_DOCS} documents. Export a backup and remove old ones first.`);

  // two people can start "the next number" at the same moment (an editor cannot reserve numbers in the settings). A NEW document whose number is
  // already taken gets the next free one, and the page is told which number it got. One quick look-up, only when a new document arrives.
  const fresh = cleanDocs.filter((x) => x.base === 0 && /^\d{1,12}$/.test(x.doc.no));
  if (fresh.length) {
    const sameNo = await dcol.find({ $or: fresh.map((x) => ({ div: x.doc.div, type: x.doc.type, prefix: x.doc.prefix, no: x.doc.no })) }, { projection: { div: 1, type: 1, prefix: 1, no: 1 } }).limit(100).toArray();
    const keyOf = (d) => `${d.div}|${d.type}|${d.prefix}`;
    const taken = new Set(sameNo.map((d) => `${keyOf(d)}|${d.no}`));
    const top = new Map(); // highest number seen so far per division+type+prefix
    for (const x of fresh) {
      if (!taken.has(`${keyOf(x.doc)}|${x.doc.no}`) || sameNo.some((d) => d._id === x.id)) continue; // free (or this very document, sent again after a lost reply)
      const k = keyOf(x.doc);
      if (!top.has(k)) {
        const all = await dcol.find({ div: x.doc.div, type: x.doc.type, prefix: x.doc.prefix }, { projection: { no: 1 } }).limit(MAX_DOCS + 1).toArray();
        top.set(k, all.reduce((m, r) => (/^\d{1,12}$/.test(r.no) ? Math.max(m, parseInt(r.no, 10)) : m), 0));
      }
      const n = top.get(k) + 1;
      if (String(n).length > 12) continue;
      top.set(k, n);
      x.doc.no = String(n).padStart(x.doc.no.length, "0").slice(-12);
      out.renumbered[x.id] = x.doc.no;
    }
  }

  if (meta) {
    const r = await writeOne(db.collection("desk"), META, meta.base, { ...meta.data, updatedAt: new Date() });
    if (r.conflict) { const cur = await db.collection("desk").findOne({ _id: META }); out.conflicts.meta = cur ? (({ _id, updatedAt, ...m }) => m)(cur) : null; } else out.meta = { rev: r.rev };
  }
  // the documents are saved a few at a time (each one is an independent record)
  for (let i = 0; i < cleanDocs.length; i += 8) {
    await Promise.all(cleanDocs.slice(i, i + 8).map(async (x) => {
      const r = await writeOne(dcol, x.id, x.base, x.doc);
      if (r.conflict) { const cur = await dcol.findOne({ _id: x.id }); out.conflicts.docs[x.id] = cur ? docView(cur) : null; } else out.docs[x.id] = r.rev;
    }));
  }
  if (delIn.length) { await dcol.deleteMany({ _id: { $in: delIn } }); out.deleted = delIn; }
  if (logs.length) {
    await db.collection("desklogs").insertMany(logs.map((l) => ({ _id: randomHex(8), ...l, exp: new Date(l.t + LOG_KEEP_DAYS * 86400000) })), { ordered: false });
  }
  return out;
}

export async function opDeskLogs(ctx, b) {
  const lim = Math.max(1, Math.min(3000, Number.isInteger(b.limit) ? b.limit : 400));
  const rows = await ctx.db.collection("desklogs").find({}).sort({ t: -1 }).limit(lim).toArray();
  return { logs: rows.map(({ _id, exp, ...l }) => l) };
}

// a Drive picture link -> this site's own picture address (the Drive ID never reaches the Desk)
export async function opDeskImg(ctx, b) {
  if (typeof b.ref !== "string") throw new Bad("Paste a Google Drive link.", "ref");
  if (/^https?:\/\//i.test(b.ref.trim()) && !/google\.com|googleusercontent\.com/i.test(b.ref)) throw new Bad("Use a Google Drive link (upload the picture to Drive, share it as “Anyone with the link”, and paste the link). Pictures from other websites cannot be shown inside the Desk.", "ref");
  const id = oneDriveId(b.ref, { field: "ref", label: "The picture", required: true });
  const tok = tokenFor(id);
  if (!tok) throw new Fail(503, "config", "Pictures are not set up yet (MEDIA_SECRET is missing).");
  return { src: "/m/" + tok + "?w=" + (b.w === 480 ? 480 : 240) };
}

// wipes the Desk completely (used right before a backup is restored). Needs a fresh authenticator code on a remembered device.
export async function opDeskReset(ctx, b) {
  oneOf(b.confirm, ["wipe"], "confirm");
  const { db } = ctx;
  await Promise.all([db.collection("deskdocs").deleteMany({}), db.collection("desklogs").deleteMany({}), db.collection("desk").deleteMany({ _id: META })]);
  await audit(db, ctx, "desk.reset", "everything in the Desk was cleared (before a restore)");
  return {};
}
