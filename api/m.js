// MEDIA HANDLER   (address on the site:  /m/<code>?w=<width>)
// The page asks for  /m/<scrambled code>  instead of a Google Drive link. This function unscrambles the code,
// fetches the picture from Google Drive on the server, and hands it back. Result: the real Drive file IDs
// never appear in the page or in the browser's network tab, and Vercel keeps a copy close to your visitors,
// which is also faster than asking Google Drive every time.
import { Readable } from "node:stream";
import { openToken } from "./_lib/token.js";
import { send } from "./_lib/http.js";

// Pictures are only ever produced at these widths, so the cache stays small and tidy.
const WIDTHS = [200, 320, 480, 640, 800, 960, 1280, 1600, 1920, 2560];
const MAX_BYTES = 14 * 1024 * 1024;
const UA = "Mozilla/5.0 (compatible; LumoMedia/1.0)";

function pickWidth(raw) {
  const n = parseInt(raw, 10);
  if (!n || n < 1) return 1600;
  return WIDTHS.find((w) => w >= n) || WIDTHS[WIDTHS.length - 1];
}

function sources(id, w, original) {
  const e = encodeURIComponent(id);
  return [
    original ? `https://lh3.googleusercontent.com/d/${e}` : `https://lh3.googleusercontent.com/d/${e}=w${w}`,
    `https://drive.google.com/thumbnail?id=${e}&sz=w${original ? 2560 : w}`,
    `https://drive.google.com/uc?export=view&id=${e}`,
  ];
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method not allowed", { Allow: "GET, HEAD" });

  const secret = process.env.MEDIA_SECRET;
  if (!secret) return send(res, 503, "Media is not configured (MEDIA_SECRET is missing).", { "Cache-Control": "no-store" });

  // stops other websites from using your pictures (and your bandwidth) inside their own pages
  if (req.headers["sec-fetch-site"] === "cross-site" && req.headers["sec-fetch-dest"] === "image")
    return send(res, 403, "Not allowed", { "Cache-Control": "no-store" });

  const url = new URL(req.url, "http://x");
  const token = url.searchParams.get("k") || url.pathname.split("/").pop();
  const id = openToken(decodeURIComponent(token || ""), secret);
  if (!id) return send(res, 404, "Not found", { "Cache-Control": "public, max-age=300" });

  const original = url.searchParams.get("o") === "1";
  const w = pickWidth(url.searchParams.get("w"));

  for (const src of sources(id, w, original)) {
    try {
      const up = await fetch(src, {
        redirect: "follow",
        headers: { "User-Agent": UA, Accept: "image/*,*/*;q=0.5" },
        signal: AbortSignal.timeout(5000),
      });
      const type = up.headers.get("content-type") || "";
      const size = Number(up.headers.get("content-length") || 0);
      if (!up.ok || !/^image\//i.test(type) || !up.body) continue;
      if (size > MAX_BYTES) continue;

      res.statusCode = 200;
      res.setHeader("Content-Type", type);
      if (size) res.setHeader("Content-Length", String(size));
      res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Disposition", "inline");
      if (req.method === "HEAD") return res.end();
      Readable.fromWeb(up.body).on("error", () => res.destroy()).pipe(res);
      return;
    } catch {
      /* try the next source */
    }
  }
  return send(res, 502, "Could not load this picture right now.", { "Cache-Control": "no-store" });
}
