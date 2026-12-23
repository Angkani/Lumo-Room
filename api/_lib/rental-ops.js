// The Rental page: every piece of gear is one small record (text and links only; photos are Drive files or web pictures, never stored here).
import { randomHex } from "./crypto.js";
import { audit } from "./guard.js";
import { Fail, Bad, recordId, clean } from "./validate.js";
import { validateGear, validateRentalSettings, GEAR_ID, MAX_GEAR, GEAR_ICONS } from "./validate-site.js";
import { gearSorted, rentalOf } from "./site-data.js";
import { tokenFor, iso, who, touch } from "./project-ops.js";

const isWeb = (v) => /^https:\/\//i.test(v || "");
const tokOf = (ref) => (!ref || isWeb(ref) ? "" : tokenFor(ref));

const view = (g) => ({
  key: g._id, id: g.id, name: g.name, cat: g.cat, spec: g.spec || "", desc: g.desc || "", rate: g.rate || "", status: g.status || "",
  booked: !!g.booked, until: g.until || "", hidden: !!g.hidden,
  photos: (g.photos || []).map((p) => ({ id: p, tok: tokOf(p) })), includes: (g.includes || []).slice(), specs: (g.specs || []).map((s) => ({ k: s.k, v: s.v })), addons: (g.addons || []).slice(),
  updatedAt: iso(g.updatedAt), updatedBy: (g.updatedBy && g.updatedBy.name) || "",
});

async function allGear(db) { return gearSorted(await db.collection("gear").find({}).limit(MAX_GEAR + 50).toArray()); }

export async function opRentalGet(ctx) {
  const { db } = ctx;
  const s = (await db.collection("settings").findOne({ _id: "site" })) || {};
  const list = await allGear(db);
  return { gear: list.map(view), rental: rentalOf(s), updatedAt: iso(s.rentalAt), icons: GEAR_ICONS, seeded: !!s.gearSeededAt || list.length > 0 };
}

export async function opRentalSave(ctx, b) {
  const { db, user } = ctx;
  const v = validateGear(b.item);
  const list = await allGear(db);
  const ids = new Set(list.map((g) => g.id));
  const now = new Date();
  if (!b.key) {
    if (list.length >= MAX_GEAR) throw new Fail(400, "limit", `That is a lot of gear already (${MAX_GEAR}). Remove old items first.`);
    let n = 0;
    for (const g of list) { const m = /^g(\d+)$/.exec(g.id); if (m) n = Math.max(n, +m[1]); }
    const id = "g" + (n + 1);
    const order = list.reduce((mx, g) => Math.max(mx, g.order ?? -1), -1) + 1;
    v.addons = v.addons.filter((a) => ids.has(a));
    const doc = { _id: randomHex(12), id, ...v, order, createdAt: now, createdBy: who(user), updatedAt: now, updatedBy: who(user) };
    await db.collection("gear").insertOne(doc);
    await touch(db);
    await audit(db, ctx, "gear.create", doc.name, { id });
    return { item: view(doc) };
  }
  const key = recordId(b.key, "key");
  const old = await db.collection("gear").findOne({ _id: key });
  if (!old) throw new Fail(404, "not_found", "That item was not found. It may have been deleted.");
  if (typeof b.base !== "string" || b.base !== iso(old.updatedAt)) throw new Fail(409, "stale", `${(old.updatedBy && old.updatedBy.name) || "Someone"} changed this item while you were editing. Reload it to see their changes.`);
  v.addons = v.addons.filter((a) => a !== old.id && ids.has(a));
  await db.collection("gear").updateOne({ _id: key }, { $set: { ...v, updatedAt: now, updatedBy: who(user) } });
  await touch(db);
  await audit(db, ctx, "gear.update", v.name, { id: old.id });
  return { item: view({ ...old, ...v, updatedAt: now, updatedBy: who(user) }) };
}

// owners only (anyone can hide an item or mark it booked)
export async function opRentalDelete(ctx, b) {
  const { db } = ctx;
  const key = recordId(b.key, "key");
  const old = await db.collection("gear").findOne({ _id: key });
  if (!old) throw new Fail(404, "not_found", "That item was not found.");
  await db.collection("gear").deleteOne({ _id: key });
  for (const g of await allGear(db)) if ((g.addons || []).includes(old.id)) await db.collection("gear").updateOne({ _id: g._id }, { $set: { addons: g.addons.filter((a) => a !== old.id) } });
  await touch(db);
  await audit(db, ctx, "gear.delete", old.name, { id: old.id });
  return {};
}

// the order of the items on the page: the full list of item codes, first to last
export async function opRentalReorder(ctx, b) {
  const { db } = ctx;
  if (!Array.isArray(b.ids) || b.ids.length > MAX_GEAR + 50 || !b.ids.every((x) => typeof x === "string" && GEAR_ID.test(x))) throw new Bad("That order is not valid.", "ids");
  const list = await allGear(db);
  const byId = new Map(list.map((g) => [g.id, g]));
  const seen = new Set();
  let order = 0, changed = 0;
  const place = async (g) => { if (g.order !== order) { await db.collection("gear").updateOne({ _id: g._id }, { $set: { order } }); changed++; } order++; };
  for (const id of b.ids) { const g = byId.get(id); if (g && !seen.has(id)) { seen.add(id); await place(g); } }
  for (const g of list) if (!seen.has(g.id)) await place(g); // anything that was not in the list keeps its relative place, after the others
  if (changed) { await touch(db); await audit(db, ctx, "gear.reorder", `${changed} item${changed === 1 ? "" : "s"} moved`, { changed }); }
  return {};
}

export async function opRentalSettings(ctx, b) {
  const { db, user } = ctx;
  const r = validateRentalSettings(b.settings);
  const s = (await db.collection("settings").findOne({ _id: "site" })) || {};
  if (typeof b.base !== "string" || b.base !== iso(s.rentalAt)) throw new Fail(409, "stale", `${(s.rentalBy && s.rentalBy.name) || "Someone"} changed the rental settings while you were editing. Reload to see their changes.`);
  const now = new Date();
  await db.collection("settings").updateOne({ _id: "site" }, { $set: { rental: r, rentalAt: now, rentalBy: who(user), changedAt: now } }, { upsert: true });
  await audit(db, ctx, "rental.settings", "category order, icons and labels");
  return { rental: r, updatedAt: iso(now) };
}

// rename a category everywhere (or merge it into another one by giving it that name)
export async function opRentalRenameCat(ctx, b) {
  const { db, user } = ctx;
  const from = clean(b.from, { max: 40, min: 1, field: "from", label: "Category" });
  const to = clean(b.to, { max: 40, min: 1, field: "to", label: "New name" });
  if (from === to) return {};
  let n = 0;
  for (const g of await allGear(db)) if (g.cat === from) { await db.collection("gear").updateOne({ _id: g._id }, { $set: { cat: to, updatedAt: new Date(), updatedBy: who(user) } }); n++; }
  const s = (await db.collection("settings").findOne({ _id: "site" })) || {};
  const r = rentalOf(s);
  // a category the person added that has no item yet can be renamed too
  if (!n && !r.catOrder.includes(from)) throw new Fail(404, "not_found", "That category is not there any more. Reload the page.");
  const catOrder = [];
  for (const c of r.catOrder) { const x = c === from ? to : c; if (!catOrder.includes(x)) catOrder.push(x); }
  const catIcons = { ...r.catIcons };
  if (catIcons[from]) { if (!catIcons[to]) catIcons[to] = catIcons[from]; delete catIcons[from]; }
  const now = new Date();
  await db.collection("settings").updateOne({ _id: "site" }, { $set: { "rental.catOrder": catOrder, "rental.catIcons": catIcons, rentalAt: now, rentalBy: who(user), changedAt: now } }, { upsert: true });
  await audit(db, ctx, "gear.renameCat", `${from} → ${to}`, { items: n });
  return await opRentalGet(ctx);
}
