// A snapshot of a client's gallery website, for the admin preview.
// Why: Google Sites (and many other sites) forbid being shown inside another page, so the live preview stays blank. Google's free PageSpeed Insights service
// opens the page on Google's own computers and returns a screenshot of it. This server asks for that picture, checks it, and hands it to the admin page.
//   - The API key lives ONLY in the server setting PAGESPEED_API_KEY. It travels in a request header to Google, never to the browser, never in the page, never in a log.
//   - Only signed-in team members can ask (same checks as every admin action), at most one snapshot every few seconds and a limited number per hour.
//   - The address comes from the PROJECT in the database (not from the browser), and must be a public https website.
//   - The answer is accepted only if it really is a small base64 picture. Nothing is stored: the admin keeps it in memory until the page is closed.
import { audit, bump } from "./guard.js";
import { Fail, Bad, recordId } from "./validate.js";
import { iso } from "./project-ops.js";

const ENDPOINT = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";
const IMG = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const MAX_IMG = 700_000;      // characters of base64 (about 500 KB): far more than a snapshot needs
const MAX_BODY = 6_000_000;   // the whole Google answer is read only up to this size
const PRIVATE_HOST = /^(localhost|.*\.(local|localhost|internal|lan|home|corp|test|invalid|example))$/i;

export function snapshotUrl(v) {
  let u;
  try { u = new URL(String(v || "")); } catch { throw new Bad("This project's gallery link is not a valid address.", "galleryUrl"); }
  const host = u.hostname.toLowerCase();
  if (u.protocol !== "https:" || u.username || u.password || !host.includes(".") || /^[\d.]+$/.test(host) || host.includes(":") || PRIVATE_HOST.test(host) || (u.port && u.port !== "443")) throw new Bad("A snapshot can only be taken of a public https:// website.", "galleryUrl");
  return u.href;
}

async function readCapped(res, cap) {
  const reader = res.body && res.body.getReader ? res.body.getReader() : null;
  if (!reader) { const t = await res.text(); if (t.length > cap) throw new Error("too big"); return t; }
  const dec = new TextDecoder(); let out = "", n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length; if (n > cap) { try { await reader.cancel(); } catch { /* closed */ } throw new Error("too big"); }
    out += dec.decode(value, { stream: true });
  }
  return out + dec.decode();
}

export async function opProjectsShot(ctx, b) {
  const { db, user } = ctx;
  const key = (process.env.PAGESPEED_API_KEY || "").trim();
  if (!key) throw new Fail(503, "no_key", "Snapshots are not turned on yet. Add PAGESPEED_API_KEY in Vercel (see README-SETUP, part 10).");
  const p = await db.collection("projects").findOne({ _id: recordId(b.id) });
  if (!p) throw new Fail(404, "not_found", "That project was not found. It may have been deleted.");
  if (!p.galleryUrl) throw new Bad("This project has no gallery link yet.", "galleryUrl");
  const url = snapshotUrl(p.galleryUrl);
  const strategy = b.strategy === "mobile" ? "mobile" : "desktop";

  if ((await bump(db, "shot:" + user._id, 6000)) > 1) throw new Fail(429, "too_fast", "One snapshot at a time. Wait a few seconds and try again.");
  if ((await bump(db, "shotH:" + user._id, 3600_000)) > 40) throw new Fail(429, "too_many", "That is a lot of snapshots this hour (40). Try again later.");

  const q = new URL(ENDPOINT);
  q.searchParams.set("url", url); q.searchParams.set("strategy", strategy); q.searchParams.set("category", "performance");
  let r;
  try {
    r = await fetch(q.href, { method: "GET", redirect: "error", headers: { "X-Goog-Api-Key": key, Accept: "application/json" }, signal: AbortSignal.timeout(55_000) });
  } catch { throw new Fail(504, "shot_timeout", "Google took too long to open that website. Try again in a minute."); }

  if (!r.ok) {
    // say what went wrong in plain words, never the key or Google's raw text
    if (r.status === 429) throw new Fail(503, "shot_quota", "Google's snapshot service is busy or the daily limit is used up. Try again later.");
    if (r.status === 400) throw new Fail(502, "shot_refused", "Google could not open that website. Check that the gallery link works for everyone (not private).");
    if (r.status === 401 || r.status === 403) throw new Fail(503, "shot_key", "Google refused the key. Check that the PageSpeed Insights API is turned on for it, and that the key may use that API.");
    throw new Fail(502, "shot_failed", "Google could not make the snapshot right now. Try again in a minute.");
  }
  let data;
  try { data = JSON.parse(await readCapped(r, MAX_BODY)); } catch { throw new Fail(502, "shot_failed", "Google sent an answer that could not be read. Try again in a minute."); }
  const audit_ = data && data.lighthouseResult && data.lighthouseResult.audits && data.lighthouseResult.audits["final-screenshot"];
  const shot = audit_ && audit_.details && audit_.details.data;
  if (typeof shot !== "string" || shot.length > MAX_IMG || !IMG.test(shot)) throw new Fail(502, "shot_none", "Google opened the website but could not take a picture of it (some sites block this). Use “Open gallery” instead.");
  await audit(db, ctx, "project.shot", p.title, { id: p._id, strategy });
  return { shot, strategy, takenAt: iso(new Date()) };
}
