// LOCAL TEST SERVER. Behaves like Vercel: serves dist/, applies the rewrites and headers from vercel.json, and runs the files in api/.
// Use:  npm run dev   then open http://localhost:3000
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, normalize } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = new URL(".", import.meta.url).pathname;
const DIST = join(ROOT, "dist");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".woff2": "font/woff2", ".ico": "image/x-icon" };

// load .env for local runs
if (existsSync(join(ROOT, ".env"))) {
  for (const line of readFileSync(join(ROOT, ".env"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}
const cfg = JSON.parse(readFileSync(join(ROOT, "vercel.json"), "utf8"));

function toRegex(source) {
  const keys = [];
  const re = source.replace(/:([a-zA-Z]+)/g, (_, k) => (keys.push(k), "([^/]+)")).replace(/\(\.\*\)/g, "(.*)");
  return { re: new RegExp("^" + re + "$"), keys };
}

export function createDevServer() {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      let path = decodeURIComponent(url.pathname);

      // headers from vercel.json
      for (const h of cfg.headers || []) {
        const { re } = toRegex(h.source);
        if (re.test(path)) for (const { key, value } of h.headers) res.setHeader(key, value);
      }
      // rewrites
      let target = path, query = new URLSearchParams(url.search);
      for (const r of cfg.rewrites || []) {
        const { re, keys } = toRegex(r.source);
        const m = path.match(re);
        if (m) {
          const dest = new URL(r.destination.replace(/:([a-zA-Z]+)/g, (_, k) => encodeURIComponent(m[keys.indexOf(k) + 1])), "http://x");
          target = dest.pathname;
          dest.searchParams.forEach((v, k) => query.set(k, v));
          break;
        }
      }
      // api functions
      if (target.startsWith("/api/")) {
        const name = target.slice(5).replace(/\/$/, "");
        const file = join(ROOT, "api", name + ".js");
        if (!/^[\w-]+$/.test(name) || !existsSync(file)) { res.statusCode = 404; return res.end("Not found"); }
        req.url = target + "?" + query.toString();
        req.query = Object.fromEntries(query);
        const mod = await import(pathToFileURL(file).href);
        return await mod.default(req, res);
      }
      // static files
      let file = normalize(join(DIST, target));
      if (!file.startsWith(DIST)) { res.statusCode = 403; return res.end("Forbidden"); }
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
      if (!existsSync(file) && existsSync(file + ".html")) file += ".html";
      if (!existsSync(file)) {
        const nf = join(DIST, "404.html");
        res.statusCode = 404;
        res.setHeader("Content-Type", TYPES[".html"]);
        return res.end(existsSync(nf) ? readFileSync(nf) : "Not found");
      }
      res.setHeader("Content-Type", TYPES[extname(file)] || "application/octet-stream");
      res.end(readFileSync(file));
    } catch (e) {
      console.error(e);
      if (!res.headersSent) res.statusCode = 500;
      res.end("Server error");
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const port = Number(process.env.PORT) || 3000;
  createDevServer().listen(port, () => console.log(`Lumo is running at http://localhost:${port}`));
}
