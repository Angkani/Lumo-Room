// DESK PAGE HANDLER (addresses on the site: /desk and /desk/<file>).
// The Desk (receipts, quotations, payments) is only ever sent to a fully signed-in OWNER, or an editor whose "Desk access" switch is on (their Desk is limited,
// see desk-ops.js). For everybody else (visitors, search engines, switched-off editors, half-signed-in people) every address under /desk answers exactly
// like a page that does not exist, so there is nothing to find. The code lives in api/_desk/
// (built from src/desk/ by build.mjs) and is NOT in the public site folder. The Desk's data goes through the normal admin door (/api/admin).
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { getDb, dbConfigured } from "./_lib/db.js";
import { loadSession, nextStep } from "./_lib/session.js";
import { deviceLogin } from "./_lib/auth-ops.js";
import { deskAccess } from "./_lib/desk-access.js";
import { clientIp, send } from "./_lib/http.js";

const DIR = new URL("./_desk/", import.meta.url);
const TYPES = { js: "application/javascript; charset=utf-8", css: "text/css; charset=utf-8", woff2: "font/woff2", html: "text/html; charset=utf-8" };

// same strict rules as the admin page: only this site's own files, no inline script. (Style ATTRIBUTES are allowed for the Desk's documents; style blocks and scripts are not.)
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'";
const HEADERS = {
  "Content-Security-Policy": CSP,
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  // "allow-popups": the print window the Desk opens keeps working, while every other website stays cut off from this page
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Strict-Transport-Security": "max-age=31536000",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

// the pages: /desk (the Desk itself), /desk/print and /desk/report (the print windows). Everything else is a script, a style or a font.
const PAGES = { "": "index.html", print: "print.html", report: "report.html" };
const SLOTS = { css: "app.css", js: "app.js", print: "print.js", sheet: "sheet.css", pview: "pview.css", report: "report.css" };

let built = null;
function load() {
  if (built) return built;
  const files = {};
  for (const n of readdirSync(DIR)) {
    if (!/^[\w.-]+\.(js|css|woff2|html)$/.test(n)) continue;
    files[n] = readFileSync(new URL(n, DIR));
  }
  const hash = (buf) => createHash("sha256").update(buf).digest("hex").slice(0, 10);
  const assets = new Map(), names = {};
  for (const [n, buf] of Object.entries(files)) {
    const ext = n.split(".").pop();
    if (ext === "html") continue;
    // scripts and styles carry a short fingerprint in their address, so a new version is always picked up
    const pub = ext === "woff2" ? n : n.replace(/\.(js|css)$/, `.${hash(buf)}.$1`);
    names[n] = pub;
    assets.set(pub, { buf, type: TYPES[ext], etag: `"${hash(buf)}"`, font: ext === "woff2" });
  }
  for (const [pub, file] of Object.entries(PAGES)) {
    if (!files[file]) continue;
    const page = String(files[file]).replace(/\{\{(\w+)\}\}/g, (m, k) => (SLOTS[k] ? names[SLOTS[k]] || "" : m));
    // the Desk page itself carries the sign-in's secret request token, so it is filled in per request (see the handler)
    assets.set(pub, { buf: Buffer.from(page), type: TYPES.html, etag: `"${hash(page)}"`, font: false, page: true, perUser: page.includes("{{csrf}}") });
  }
  built = assets;
  return built;
}

const nope = (res) => send(res, 404, "Not found", { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex" });

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") return nope(res);
  try {
    // the address after /desk/ (empty = the page itself). Vercel hands it over as ?p= (req.query); the path is the fallback.
    const u = new URL(req.url, "http://x");
    const seg = u.pathname.replace(/\/+$/, "").split("/");
    let name = req.query && req.query.p != null ? req.query.p : u.searchParams.get("p");
    if (name == null) name = seg[1] === "desk" && seg.length > 2 ? seg[2] : "";
    name = String(Array.isArray(name) ? name[0] : name);
    if (!/^[\w.-]{0,100}$/.test(name) || !dbConfigured()) return nope(res);
    const db = await getDb();
    const ctx = { req, res, db, ip: clientIp(req), user: null, sess: null };
    let found = await loadSession(db, req);
    // a remembered device may have lost its 2-hour sign-in: let it come back quietly here too, so a bookmarked /desk still opens
    if (!found) { const d = await deviceLogin(ctx); if (d) found = { user: d.user, sess: d.sess }; }
    if (!found || !deskAccess(found.user) || nextStep(found.user, found.sess) !== "ok") return nope(res);

    const a = load().get(name);
    if (!a) return nope(res);
    let buf = a.buf, etag = a.etag;
    if (a.perUser) {
      // the page carries this sign-in's request token (so opening the Desk needs no extra round trip to the database); a different sign-in gets a different page
      const tok = String(found.sess.csrf || "").replace(/[^\w.~-]/g, "");
      buf = Buffer.from(a.buf.toString("utf8").replace("{{csrf}}", tok));
      etag = `"${createHash("sha256").update(buf).digest("hex").slice(0, 12)}"`;
    }
    for (const [k, v] of Object.entries(HEADERS)) res.setHeader(k, v);
    res.setHeader("Content-Type", a.type);
    res.setHeader("ETag", etag);
    res.setHeader("Cache-Control", a.font ? "private, max-age=604800" : "private, no-cache");
    if (a.page) res.setHeader("Vary", "Cookie");
    if (req.headers["if-none-match"] === etag) { res.statusCode = 304; return res.end(); }
    res.statusCode = 200;
    res.setHeader("Content-Length", String(buf.length));
    return res.end(req.method === "HEAD" ? undefined : buf);
  } catch (e) {
    console.error("[desk] error:", e && e.message ? String(e.message).slice(0, 200) : e);
    return send(res, 503, "Unavailable", { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
  }
}
