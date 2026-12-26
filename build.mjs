// BUILD SCRIPT. Vercel runs this by itself every time you push to GitHub (see vercel.json). You never need to run or edit it.
//
// What it does:
//   1. Joins the files in src/ into one small stylesheet and one small script, minified (spaces, comments and readable names removed).
//   2. Scrambles every Google Drive picture ID found in src/content/ into a media code (needs MEDIA_SECRET). The server (api/m.js) unscrambles it.
//   3. Writes the final site into dist/ together with robots.txt, sitemap.xml, link-preview tags and a "no JavaScript" message.
//   4. Checks that no Drive ID, Google Form link or form question code ended up in the finished files.
//   5. Builds the admin page (src/admin/ -> dist/admin/).
//   6. If MONGODB_URI is set, the project catalog comes from the database (what the team edits in /admin) instead of src/content/projects.js.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { join } from "node:path";
import vm from "node:vm";
import { transform } from "esbuild";
import { minify as minifyHtml } from "html-minifier-terser";
import { sealId, sealMedia, splitMedia, driveId } from "./api/_lib/token.js";
import { buildEngine, engineSource } from "./api/_lib/catalog.js";
import { crewSource, gearSource } from "./api/_lib/site-data.js";

const ROOT = new URL(".", import.meta.url).pathname;
const SRC = join(ROOT, "src");
const DIST = join(ROOT, "dist");
const read = (p) => readFileSync(p, "utf8");
const log = (...a) => console.log("[build]", ...a);
const kb = (n) => (n / 1024).toFixed(1) + " KB";

// ---- local .env (only for running on your own computer; on Vercel the variables come from the dashboard)
if (existsSync(join(ROOT, ".env"))) {
  for (const line of read(join(ROOT, ".env")).split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}

const SECRET = (process.env.MEDIA_SECRET || "").trim();
const isProd = process.env.VERCEL_ENV === "production";
if (!SECRET) {
  const msg = "MEDIA_SECRET is not set. Add it in Vercel > Project > Settings > Environment Variables (any long random text, 40+ characters), then redeploy.";
  if (isProd) throw new Error(msg);
  console.warn("[build] WARNING:", msg, "\n[build] Continuing WITHOUT hiding the Drive IDs (fine for testing only).");
} else if (SECRET.length < 24) {
  throw new Error("MEDIA_SECRET is too short. Use at least 24 characters (40 or more is better).");
}

// ---- the page template tells us which files to join, and in what order
const template = read(join(SRC, "index.html"));
const block = (name) => {
  const m = template.match(new RegExp(`<!-- build:${name} -->([\\s\\S]*?)<!-- /build:${name} -->`));
  if (!m) throw new Error(`src/index.html is missing the build:${name} block`);
  return m[0];
};
const cssBlock = block("css"), jsBlock = block("js");
const cssFiles = [...cssBlock.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
const jsFiles = [...jsBlock.matchAll(/src="([^"]+)"/g)].map((m) => m[1]);
const contentFiles = jsFiles.filter((f) => f.startsWith("content/"));

// ---- 1. read the content and find every media reference
let contentText = new Map(contentFiles.map((f) => [f, read(join(SRC, f))]));
const evalContent = () => vm.runInNewContext(
  [...contentText.values()].join("\n") + "\n;({CONFIG:typeof CONFIG!=='undefined'?CONFIG:{},PROJECTS:typeof PROJECTS!=='undefined'?PROJECTS:[],GEAR:typeof GEAR!=='undefined'?GEAR:[],TEAM:typeof TEAM!=='undefined'?TEAM:[],FILMS:typeof FILMS!=='undefined'?FILMS:[]})",
  {}, { timeout: 3000 });

// ---- 1b. where do the projects come from?
//   CATALOG_JSON  = a saved copy of the catalog (used by the automated tests)
//   MONGODB_URI   = the live database (what the team edits at /admin). If it cannot be read the build STOPS, so the last good site stays online.
//   neither       = the hand-written list in src/content/projects.js
const staticList = vm.runInNewContext(contentText.get("content/projects.js") + "\n;({P:typeof PROJECTS!=='undefined'?PROJECTS:[],G:typeof GALLERY_URL!=='undefined'?GALLERY_URL:'',F:typeof FILMS!=='undefined'?FILMS:[]})", {}, { timeout: 3000 });
// the hand-written crew and gear lists (imported into the admin once; after that the admin is the truth)
const staticOf = (file, expr) => vm.runInNewContext(contentText.get(file) + "\n;(" + expr + ")", {}, { timeout: 3000 });
const staticTeam = staticOf("content/team.js", "typeof TEAM!=='undefined'?TEAM:[]");
const staticGear = staticOf("content/gear.js", "typeof GEAR!=='undefined'?GEAR:[]");
const staticGroup = staticOf("content/site.js", "typeof CONFIG!=='undefined'?CONFIG.groupPhoto||'':''");
let catalogSource = "src/content/projects.js";
let snapshot = null;
if ((process.env.CATALOG_JSON || "").trim()) {
  snapshot = JSON.parse(read(process.env.CATALOG_JSON.trim()));
  catalogSource = "saved copy (CATALOG_JSON)";
} else if ((process.env.MONGODB_URI || "").trim()) {
  const { getDb, closeDb } = await import("./api/_lib/db.js");
  const { loadForBuild } = await import("./api/_lib/catalog.js");
  try {
    snapshot = await loadForBuild(await getDb(), staticList.P, { team: staticTeam, gear: staticGear, groupPhoto: staticGroup });
    catalogSource = "MongoDB Atlas";
  } catch (e) {
    throw new Error("Could not read the project catalog from MongoDB Atlas, so the build was stopped (your live site is untouched). Check MONGODB_URI / Network Access in Atlas. Reason: " + String(e && e.message).replace(/mongodb(\+srv)?:\/\/\S+/gi, "mongodb://***").slice(0, 200));
  } finally {
    await closeDb();
  }
}
let crewFrom = "src/content/team.js", gearFrom = "src/content/gear.js";
let catalogCount = staticList.P.length, filmCount = staticList.F.length;
if (snapshot) {
  const eng = buildEngine(snapshot.projects || [], snapshot.settings || {}, Date.now(), snapshot.films || []);
  contentText.set("content/projects.js", engineSource(eng, staticList.G));
  // crew and rental: when the admin database holds them, they replace the hand-written files (otherwise team.js and gear.js are used as they are)
  const crew = snapshot.crew || (snapshot.settings && snapshot.settings.crew) || null;
  if (crew) { contentText.set("content/team.js", crewSource(crew)); crewFrom = "the admin"; }
  if (Array.isArray(snapshot.gear)) { contentText.set("content/gear.js", gearSource(snapshot.gear, snapshot.settings && snapshot.settings.rental)); gearFrom = "the admin"; }
  catalogCount = eng.projects.length;
  filmCount = eng.films.length;
}

const data = evalContent();
const CONFIG = data.CONFIG;
// the logo + favicon codes for the admin page and the "page not found" page. Same scrambled codes as the website uses, so no Drive ID is ever written out.
// (A logo that is a web address, not a Drive file, cannot be shown on those two pages: their strict policy only allows this site's own pictures, so the old "L" / the word is used.)
const brandTok = (v) => { const id = typeof v === "string" ? splitMedia(v.trim()).id : ""; return SECRET && id ? sealId(id, SECRET) : ""; };
const BRAND = { logo: brandTok(CONFIG.logo), dark: brandTok(CONFIG.logoDark), fav: brandTok(CONFIG.favicon) || brandTok(CONFIG.logo), mono: !!CONFIG.logoMono };
const slugSet = new Set((data.PROJECTS || []).map((p) => p.id));

const MEDIA_KEYS = new Set(["logo", "logoDark", "favicon", "heroPhoto", "groupPhoto", "photo", "photos", "png", "back", "icon", "cover", "thumb", "video", "heroVideo", "topVideo"]);
const found = new Set();
(function walk(node, key, parent) {
  if (typeof node === "string") {
    if ((MEDIA_KEYS.has(key) || parent === "files") && splitMedia(node).id) found.add(node);
    return;
  }
  if (Array.isArray(node)) return node.forEach((n) => walk(n, key, parent));
  if (node && typeof node === "object") for (const [k, v] of Object.entries(node)) walk(v, k, key);
})(data, "", "");

// videos are scrambled too (keys "video" and "heroVideo"): the page only holds a code, and /v/<code> (api/v.js) sends the browser on to Drive
// when someone presses play. The film itself is not carried by the server (it streams from Drive), so the Drive link is visible to the browser at that moment.

// ---- 2. scramble the picture IDs
let protectedCount = 0, rawIds = new Set([...found].map((v) => splitMedia(v).id));
if (SECRET) {
  for (const original of found) {
    const token = sealMedia(original, SECRET); // a photo with a crop ("<id>@x,y,w,h") gets a code that carries the crop
    let hits = 0;
    for (const [f, text] of contentText) {
      for (const q of ['"', "'"]) {
        const needle = q + original + q;
        const n = text.split(needle).length - 1;
        if (n) { hits += n; contentText.set(f, contentText.get(f).split(needle).join(q + token + q)); }
      }
    }
    if (hits) protectedCount += 1;
    else console.warn("[build] could not find this media value again in src/content:", original.slice(0, 40));
  }
}

// ---- 3. JavaScript: join, wrap, minify
const iconDir = join(ROOT, "static", "icons");
const iconFiles = existsSync(iconDir) ? readdirSync(iconDir).filter((n) => /\.(svg|png)$/.test(n)) : [];
const jsParts = [`var ICON_FILES=${JSON.stringify(iconFiles)};`].concat(jsFiles.map((f) => (contentText.has(f) ? contentText.get(f) : read(join(SRC, f)))));
const wrapped = "(function(){\n" + jsParts.join("\n;\n") + "\n})();\n";
const appJs = (await transform(wrapped, { minify: true, target: "es2018", legalComments: "none", charset: "utf8", loader: "js" })).code;
const bootJs = (await transform(read(join(SRC, "scripts/boot.js")), { minify: true, target: "es2018", legalComments: "none", charset: "utf8", loader: "js" })).code;

// ---- 4. CSS: join and minify
const css = cssFiles.map((f) => read(join(SRC, f))).join("\n");
const siteCss = (await transform(css, { loader: "css", minify: true, legalComments: "none", target: ["chrome90", "firefox90", "safari14", "edge90"] })).code;

const hash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 10);
const files = { [`assets/boot.${hash(bootJs)}.js`]: bootJs, [`assets/app.${hash(appJs)}.js`]: appJs, [`assets/site.${hash(siteCss)}.css`]: siteCss };
const [bootName, appName, cssName] = Object.keys(files);

// ---- 5. address of the site (for link previews and the sitemap)
let site = (process.env.SITE_URL || CONFIG.siteUrl || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL : "")).trim().replace(/\/+$/, "");
if (site && !/^https?:\/\//.test(site)) site = "https://" + site;

const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const siteName = "Lumo Room";
const descr = (template.match(/<meta name="description" content="([^"]*)"/) || [, ""])[1];

let seo = "";
if (site) {
  seo += `<link rel="canonical" href="${esc(site)}/">\n<meta property="og:url" content="${esc(site)}/">\n`;
}
seo += `<meta property="og:site_name" content="${siteName}">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="Lumo">\n<meta name="twitter:description" content="High-end production from our indoor studio. Professional equipment for rent.">\n`;
let ogImage = "";
if (site && SECRET && CONFIG.heroPhoto && driveId(CONFIG.heroPhoto)) ogImage = `${site}/m/${sealId(driveId(CONFIG.heroPhoto), SECRET)}?w=1280`;
else if (site && CONFIG.heroPhoto && /^https:\/\//.test(CONFIG.heroPhoto) && !driveId(CONFIG.heroPhoto)) ogImage = CONFIG.heroPhoto;
if (ogImage) seo += `<meta property="og:image" content="${esc(ogImage)}">\n<meta name="twitter:image" content="${esc(ogImage)}">\n`;

const social = Object.values(CONFIG.social || {}).filter((u) => /^https?:\/\//.test(u));
const ld = { "@context": "https://schema.org", "@type": "ProfessionalService", name: siteName, description: descr };
if (site) ld.url = site + "/";
if (ogImage) ld.image = ogImage;
if (CONFIG.email) ld.email = CONFIG.email;
if (CONFIG.phone) ld.telephone = String(CONFIG.phone).replace(/\s+/g, " ");
if (social.length) ld.sameAs = social;
if (CONFIG.address && !/^studio address/i.test(CONFIG.address)) ld.address = CONFIG.address;
seo += `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;

const noscript = `<noscript><main style="font:16px/1.6 system-ui,sans-serif;max-width:36rem;margin:12vh auto;padding:0 1.25rem;color:#17150F"><h1 style="font-weight:300">${siteName}</h1><p>${esc(descr)}</p><p>This site needs JavaScript to show our work and rental list. You can still reach us directly:` +
  `${CONFIG.email ? ` <a href="mailto:${esc(CONFIG.email)}">${esc(CONFIG.email)}</a>` : ""}${CONFIG.phone ? ` &middot; ${esc(CONFIG.phone)}` : ""}.</p></main></noscript>`;

// ---- 6. page
let html = template
  .replace(cssBlock, `<link rel="stylesheet" href="/${cssName}">`)
  .replace(jsBlock, `<script defer src="/${appName}"></script>`)
  .replace('<script src="scripts/boot.js"></script>', `<script src="/${bootName}"></script>`)
  .replace("<!--@seo-->", seo)
  .replace("<!--@noscript-->", noscript);
if (/scripts\/boot\.js|build:css|build:js|@seo|@noscript/.test(html.replace(/<!--[\s\S]*?-->/g, ""))) throw new Error("template placeholders were not all replaced");
html = await minifyHtml(html, {
  collapseWhitespace: true, conservativeCollapse: true, removeComments: true,
  removeEmptyAttributes: false, removeRedundantAttributes: false, collapseBooleanAttributes: false,
  removeAttributeQuotes: false, removeOptionalTags: false, decodeEntities: false, keepClosingSlash: true,
  minifyCSS: false, minifyJS: false, sortAttributes: false, sortClassName: false,
});
files["index.html"] = html;

// ---- 7. write dist/
rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, "assets"), { recursive: true });
if (existsSync(join(ROOT, "static"))) cpSync(join(ROOT, "static"), DIST, { recursive: true });
for (const [name, text] of Object.entries(files)) writeFileSync(join(DIST, name), text);
// the "page not found" page shows the logo (the dark-theme one when the visitor's device is in dark mode); with no logo it keeps the word "Lumo"
if (existsSync(join(DIST, "404.html"))) {
  let nf = read(join(DIST, "404.html"));
  const pic = (tok, cls) => `<img class="lg ${cls}" src="/m/${tok}?w=640" alt="">`;
  let logos = "";
  if (BRAND.logo) logos = BRAND.dark ? pic(BRAND.logo, "lg-l") + pic(BRAND.dark, "lg-d") : pic(BRAND.logo, "lg-l" + (BRAND.mono ? " lg-m" : " lg-p"));
  if (logos) nf = nf.replace("<!--@logo-->", logos).replace('<h1 class="wm">', '<h1 class="wm has">');
  nf = nf.replace("<!--@logo-->", "");
  writeFileSync(join(DIST, "404.html"), nf);
}
if (!existsSync(join(DIST, "robots.txt")) || site) {
  writeFileSync(join(DIST, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /api/\n${site ? `Sitemap: ${site}/sitemap.xml\n` : ""}`);
}
if (site) writeFileSync(join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${esc(site)}/</loc></url></urlset>\n`);

// ---- 7b. the admin page (/admin): its own small bundle, no inline script or style (the page's strict policy forbids them)
const adminDir = join(SRC, "admin");
const adminFiles = {};
if (existsSync(join(adminDir, "index.html"))) {
  const jsList = readdirSync(adminDir).filter((f) => /^\d\d-.+\.js$/.test(f)).sort();
  const adminJs = (await transform('"use strict";(function(){\n' + jsList.map((f) => read(join(adminDir, f))).join("\n;\n") + "\n})();", { minify: true, target: "es2018", legalComments: "none", charset: "utf8", loader: "js" })).code;
  // the two Lumo fonts, kept on this server (the same files the Desk uses), at hashed addresses so the browser keeps them
  const putFont = (file) => { const buf = readFileSync(join(SRC, "desk", "fonts", file)); const name = `assets/font-${file.replace(/\.woff2$/, "")}.${hash(buf)}.woff2`; mkdirSync(join(DIST, "assets"), { recursive: true }); writeFileSync(join(DIST, name), buf); return "/" + name; };
  const fOutfit = putFont("outfit.woff2"), fAlbert = putFont("albert-sans.woff2");
  const adminCss = (await transform(read(join(adminDir, "admin.css")).replaceAll("__FONT_OUTFIT__", fOutfit).replaceAll("__FONT_ALBERT__", fAlbert), { loader: "css", minify: true, legalComments: "none", target: ["chrome90", "firefox90", "safari14", "edge90"] })).code;
  const aj = `admin/assets/admin.${hash(adminJs)}.js`, ac = `admin/assets/admin.${hash(adminCss)}.css`;
  let page = read(join(adminDir, "index.html"))
    .replace(/<!-- build:css -->[\s\S]*?<!-- \/build:css -->/, `<link rel="stylesheet" href="/${ac}">`)
    .replace(/<!-- build:js -->[\s\S]*?<!-- \/build:js -->/, `<script defer src="/${aj}"></script>`);
  // the logo and tab icon (codes only; the picture is fetched from this site's own /m/ address)
  page = page.replace('<body data-logo="" data-logo-dark="" data-mono="0">', `<body data-logo="${BRAND.logo}" data-logo-dark="${BRAND.dark}" data-mono="${BRAND.mono ? 1 : 0}">`);
  if (BRAND.fav) page = page.replace('<link rel="icon" href="data:,">', `<link rel="icon" href="/m/${BRAND.fav}?w=200">`);
  page = await minifyHtml(page, { collapseWhitespace: true, conservativeCollapse: true, removeComments: true, removeAttributeQuotes: false, removeOptionalTags: false, keepClosingSlash: true, minifyCSS: false, minifyJS: false });
  adminFiles["admin/index.html"] = page; adminFiles[aj] = adminJs; adminFiles[ac] = adminCss;
  // the gallery preview frame (/pv): a separate tiny page, because the admin page itself may never frame another website
  if (existsSync(join(adminDir, "pv.html"))) {
    adminFiles["pv.js"] = (await transform(read(join(adminDir, "pv.js")), { minify: true, target: "es2018", legalComments: "none", charset: "utf8", loader: "js" })).code;
    adminFiles["pv.css"] = (await transform(read(join(adminDir, "pv.css")), { loader: "css", minify: true, legalComments: "none" })).code;
    adminFiles["pv.html"] = await minifyHtml(read(join(adminDir, "pv.html")), { collapseWhitespace: true, conservativeCollapse: true, removeComments: true, removeAttributeQuotes: false, removeOptionalTags: false, keepClosingSlash: true });
  }
  for (const [name, text] of Object.entries(adminFiles)) { mkdirSync(join(DIST, name, ".."), { recursive: true }); writeFileSync(join(DIST, name), text); }
}

// ---- 7c. the Desk (/desk, owner only): built into api/_desk/ (NOT into the public dist/), and served by api/desk.js only after sign-in
// Its pieces live in src/desk/. They are joined into: app.js, app.css, and the print / report windows' own small files.
const deskDir = join(SRC, "desk");
const deskOut = join(ROOT, "api", "_desk");
let deskBytes = 0;
if (existsSync(join(deskDir, "app.js"))) {
  const mj = (code) => transform(code, { minify: true, target: "es2018", legalComments: "none", charset: "utf8", loader: "js" }).then((r) => r.code);
  const mc = (code) => transform(code, { loader: "css", minify: true, legalComments: "none", target: ["chrome90", "firefox90", "safari14", "edge90"] }).then((r) => r.code);
  const dp = (n) => read(join(deskDir, n));
  const deskJs = await mj("(function(){'use strict';\n" + [dp("qr.js"), dp("app.js"), dp("store.js"), dp("boot.js")].join("\n;\n") + "\n})();");
  const out = {
    "app.js": deskJs,
    "app.css": await mc([dp("fonts-ui.css"), dp("fonts-paper.css"), dp("sheet.css"), dp("base.css"), dp("dash.css"), dp("theme.css"), dp("extra.css")].join("\n")),
    "sheet.css": await mc([dp("fonts-paper.css"), dp("sheet.css")].join("\n")),
    "pview.css": await mc(dp("pview.css")),
    "report.css": await mc([dp("dash.css"), dp("report.css")].join("\n")),
    "print.js": await mj(dp("print.js")),
  };
  const body = dp("body.html");
  const page = (f) => minifyHtml(read(join(deskDir, f)).replace("{{body}}", body), { collapseWhitespace: true, conservativeCollapse: true, removeComments: true, removeAttributeQuotes: false, removeOptionalTags: false, keepClosingSlash: true, minifyCSS: false, minifyJS: false });
  out["index.html"] = await page("index.tpl.html");
  out["print.html"] = await page("print.tpl.html");
  out["report.html"] = await page("report.tpl.html");
  rmSync(deskOut, { recursive: true, force: true });
  mkdirSync(deskOut, { recursive: true });
  for (const [n, c] of Object.entries(out)) { writeFileSync(join(deskOut, n), c); deskBytes += c.length; }
  for (const [src, dst] of [["outfit", "font-outfit"], ["albert-sans", "font-albert-sans"], ["montserrat", "font-montserrat"], ["montserrat-ext", "font-montserrat-ext"]]) {
    const b = readFileSync(join(deskDir, "fonts", src + ".woff2")); writeFileSync(join(deskOut, dst + ".woff2"), b); deskBytes += b.length;
  }
  // the site logo (scrambled code, never a Drive ID) so the Desk can show it; the file is optional
  writeFileSync(join(deskOut, "brand.json"), JSON.stringify(BRAND));
  // the page may never contain anything private either
  const deskText = Object.values(out).join("\n");
  for (const k of ["ADMIN_SECRET", "SETUP_TOKEN", "MONGODB_URI", "VERCEL_DEPLOY_HOOK_URL", "GOOGLE_API_KEY", "PAGESPEED_API_KEY", "CRON_SECRET", "MEDIA_SECRET"]) {
    const v = (process.env[k] || "").trim();
    if (v.length >= 8 && deskText.includes(v)) throw new Error("PRIVATE DATA FOUND IN THE DESK FILES: the value of " + k);
  }
}

// ---- 8. leak check: nothing private may be inside the finished files
const outText = Object.values(files).join("\n");
for (const k of ["ADMIN_SECRET", "SETUP_TOKEN", "MONGODB_URI", "VERCEL_DEPLOY_HOOK_URL", "GOOGLE_API_KEY", "PAGESPEED_API_KEY", "CRON_SECRET", "MEDIA_SECRET"]) {
  const v = (process.env[k] || "").trim();
  if (v.length >= 8 && (outText + Object.values(adminFiles).join("\n")).includes(v)) throw new Error("PRIVATE DATA FOUND IN THE FINISHED SITE: the value of " + k);
}
const leaks = [];
if (SECRET) for (const id of rawIds) if (outText.includes(id)) leaks.push("Drive ID " + id.slice(0, 8) + "...");
if (/docs\.google\.com\/forms/.test(outText)) leaks.push("Google Form link");
if (/entry\.\d{6,}/.test(outText)) leaks.push("Google Form question code");
const stray = [...contentText.values()].join("\n").match(/["'][A-Za-z0-9_-]{28,}["']/g) || [];
const strayIds = [...new Set(stray.map((s) => s.slice(1, -1)))].filter((s) => !s.startsWith("m~") && !slugSet.has(s) && /\d/.test(s) && /[a-z]/i.test(s));
if (leaks.length) throw new Error("PRIVATE DATA FOUND IN THE FINISHED SITE: " + leaks.join(", "));
if (SECRET && strayIds.length) console.warn("[build] WARNING: these look like Drive IDs but were not scrambled (use them under photo, photos, png, back, icon or logo):", strayIds.map((s) => s.slice(0, 10) + "...").join(", "));

log(`pictures, logos and films hidden: ${SECRET ? protectedCount : 0}`);
log(`index.html ${kb(html.length)} | app.js ${kb(appJs.length)} (${kb(gzipSync(appJs).length)} gzipped) | site.css ${kb(siteCss.length)} (${kb(gzipSync(siteCss).length)} gzipped)`);
log(`crew page: ${data.TEAM.length} (from ${crewFrom}) | rental items: ${data.GEAR.length} (from ${gearFrom})`);
log(`projects: ${catalogCount} (from ${catalogSource}) | extra films: ${filmCount} | brands: ${((CONFIG.brands && CONFIG.brands.items) || []).length}`);
if (Object.keys(adminFiles).length) log(`admin page built: /admin (${kb(Object.values(adminFiles).reduce((n, t) => n + t.length, 0))})`);
if (deskBytes) log(`desk built into api/_desk/ (${kb(deskBytes)}, served only to a signed-in owner)`);
log(`brand icons found in static/icons: ${iconFiles.length}`);
log(`site address: ${site || "(not set, link previews and sitemap are skipped)"}`);
log("leak check: OK, no Drive ID, form link or form question code in dist/");
