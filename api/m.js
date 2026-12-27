// MEDIA HANDLER   (address on the site:  /m/<code>?w=<width>   and, for logos,  ?t=1  to cut away the empty margin around the picture)
// The page asks for  /m/<scrambled code>  instead of a Google Drive link. This function unscrambles the code,
// fetches the picture from Google Drive on the server, and hands it back. Result: the real Drive file IDs
// never appear in the page or in the browser's network tab, and Vercel keeps a copy close to your visitors,
// which is also faster than asking Google Drive every time.
import { Readable } from "node:stream";
import { openMedia } from "./_lib/token.js";
import { send } from "./_lib/http.js";

// Pictures are only ever produced at these widths, so the cache stays small and tidy.
const WIDTHS = [200, 320, 480, 640, 800, 960, 1280, 1600, 1920, 2560];
const MAX_BYTES = 14 * 1024 * 1024;
const UA = "Mozilla/5.0 (compatible; LumoMedia/1.0)";

// cropping is done with "sharp". If it is ever missing the picture is still served, just uncropped.
let sharpP = null;
const getSharp = () => (sharpP ||= import("sharp").then((m) => m.default || m).catch(() => null));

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
  const { id, crop } = openMedia(decodeURIComponent(token || ""), secret);
  if (!id) return send(res, 404, "Not found", { "Cache-Control": "public, max-age=300" });

  const original = url.searchParams.get("o") === "1";
  const w = pickWidth(url.searchParams.get("w"));
  const biggest = WIDTHS[WIDTHS.length - 1];
  // ?t=1 (logos on paper): the empty margin round the picture is cut away, so the mark itself fills the space it is given
  const trim = url.searchParams.get("t") === "1" && !crop;

  // a cropped (or trimmed) picture is tried that way first; if it is impossible right now the plain picture is served (briefly cached) rather than nothing
  for (const mode of crop ? [{ crop }, {}] : trim ? [{ trim: true }, {}] : [{}]) {
    const useCrop = mode.crop || null, useTrim = !!mode.trim;
    // when cropping, ask Drive for enough pixels that the cropped part still has the width wanted
    const fetchW = useCrop ? WIDTHS.find((x) => x >= Math.min(w / useCrop[2], biggest)) || biggest : w;
    const planned = useCrop || useTrim;
    const keep = planned || !(crop || trim) ? "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800" : "public, max-age=60, s-maxage=60";
    // trimming starts from the full-size file, so the mark keeps all its sharpness once the margin is gone
    for (const src of sources(id, fetchW, (original && !useCrop) || useTrim)) {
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

        if (useTrim && req.method !== "HEAD") {
          const out = await trimmed(up, w);
          if (!out) continue; // could not trim this copy: try the next source
          res.statusCode = 200;
          res.setHeader("Content-Type", out.type);
          res.setHeader("Content-Length", String(out.data.length));
          res.setHeader("Cache-Control", keep);
          res.setHeader("X-Content-Type-Options", "nosniff");
          res.setHeader("Content-Disposition", "inline");
          return res.end(out.data);
        }

        if (useCrop && req.method !== "HEAD") {
          const out = await cropped(up, useCrop, w, original);
          if (!out) continue; // could not crop this copy: try the next source
          res.statusCode = 200;
          res.setHeader("Content-Type", "image/jpeg");
          res.setHeader("Content-Length", String(out.length));
          res.setHeader("Cache-Control", keep);
          res.setHeader("X-Content-Type-Options", "nosniff");
          res.setHeader("Content-Disposition", "inline");
          return res.end(out);
        }

        res.statusCode = 200;
        res.setHeader("Content-Type", useCrop ? "image/jpeg" : useTrim ? "image/png" : type);
        if (size && !planned) res.setHeader("Content-Length", String(size));
        res.setHeader("Cache-Control", keep);
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Content-Disposition", "inline");
        if (req.method === "HEAD") return res.end();
        Readable.fromWeb(up.body).on("error", () => res.destroy()).pipe(res);
        return;
      } catch {
        /* try the next source */
      }
    }
  }
  return send(res, 502, "Could not load this picture right now.", { "Cache-Control": "no-store" });
}

// read the (size-capped) picture, cut out the crop, shrink to the asked width, hand back a JPEG. Returns null when it cannot.
async function cropped(up, crop, w, original) {
  const sharp = await getSharp();
  if (!sharp) return null;
  try {
    const chunks = []; let n = 0;
    for await (const c of Readable.fromWeb(up.body)) { n += c.length; if (n > MAX_BYTES) return null; chunks.push(c); }
    const buf = Buffer.concat(chunks);
    const img = sharp(buf, { failOn: "error", limitInputPixels: 80e6 }).rotate();
    const meta = await img.metadata();
    const rot = meta.orientation && meta.orientation >= 5; // sideways photos report swapped sizes
    const W = rot ? meta.height : meta.width, H = rot ? meta.width : meta.height;
    if (!W || !H) return null;
    const left = Math.min(W - 1, Math.round(crop[0] * W)), top = Math.min(H - 1, Math.round(crop[1] * H));
    const cw = Math.max(1, Math.min(W - left, Math.round(crop[2] * W))), ch = Math.max(1, Math.min(H - top, Math.round(crop[3] * H)));
    // never make the picture bigger than the pixels we really have
    const outW = original ? cw : Math.min(w, cw);
    return await img.extract({ left, top, width: cw, height: ch }).resize({ width: outW, withoutEnlargement: true }).jpeg({ quality: 84, progressive: true }).toBuffer();
  } catch {
    return null;
  }
}

// read the (size-capped) picture, cut away the empty margin (transparent, or the colour of the corner), shrink to the asked width.
// A picture with see-through parts stays a PNG (the see-through is kept); any other becomes a high-quality JPEG. Returns null when it cannot.
async function trimmed(up, w) {
  const sharp = await getSharp();
  if (!sharp) return null;
  try {
    const chunks = []; let n = 0;
    for await (const c of Readable.fromWeb(up.body)) { n += c.length; if (n > MAX_BYTES) return null; chunks.push(c); }
    const buf = Buffer.concat(chunks);
    const base = sharp(buf, { failOn: "error", limitInputPixels: 80e6 }).rotate();
    const meta = await base.metadata();
    const cut = await base.trim({ threshold: 10 }).raw().toBuffer({ resolveWithObject: true });
    let { width, height, channels } = cut.info;
    // a blank picture, or one where only a speck is left, is not worth cutting: let the plain picture be served instead
    if (!width || !height || width < 12 || height < 12) return null;
    const img = sharp(cut.data, { raw: { width, height, channels } }).resize({ width: Math.min(w, width), withoutEnlargement: true });
    if (meta.hasAlpha) return { type: "image/png", data: await img.png({ compressionLevel: 9 }).toBuffer() };
    return { type: "image/jpeg", data: await img.jpeg({ quality: 92, progressive: true }).toBuffer() };
  } catch {
    return null;
  }
}
