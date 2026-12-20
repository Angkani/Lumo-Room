// VIDEO HANDLER   (address on the site:  /v/<code>)
// Same idea as api/m.js, for videos. The page only ever contains the scrambled code. When someone presses play,
// the browser asks  /v/<code>  and this function sends it on to the video in Google Drive.
//
// Why a redirect and not a stream: a serverless function cannot carry big video files (time and size limits), and Google Drive
// already streams them well. So the Drive link is NOT in the page, NOT in the build, NOT in the config. It is only seen by the
// browser at the moment of playing (same as any site that plays a video from another service). Be honest with yourself about that.
//
//   /v/<code>            the video file (normal)
//   /v/<code>?alt=1      the same file through Drive's second address (the page tries it if the first one fails)
//   /v/<code>?view=1     Drive's own viewer page, used by the "Watch on Drive" link when a browser cannot play the file
import { openToken } from "./_lib/token.js";
import { send } from "./_lib/http.js";

const TARGETS = {
  file: (id) => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`,
  alt: (id) => `https://drive.google.com/uc?export=download&id=${id}`,
  view: (id) => `https://drive.google.com/file/d/${id}/view`,
};

export default function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method not allowed", { Allow: "GET, HEAD" });

  const secret = process.env.MEDIA_SECRET;
  if (!secret) return send(res, 503, "Media is not configured (MEDIA_SECRET is missing).", { "Cache-Control": "no-store" });

  // stops other websites from embedding your films (and spending your Drive quota)
  if (req.headers["sec-fetch-site"] === "cross-site" && /^(video|audio|iframe|embed|object)$/.test(String(req.headers["sec-fetch-dest"] || "")))
    return send(res, 403, "Not allowed", { "Cache-Control": "no-store" });

  const url = new URL(req.url, "http://x");
  const token = url.searchParams.get("k") || url.pathname.split("/").pop();
  const id = openToken(decodeURIComponent(token || ""), secret);
  if (!id) return send(res, 404, "Not found", { "Cache-Control": "public, max-age=300" });

  const kind = url.searchParams.get("view") === "1" ? "view" : url.searchParams.get("alt") === "1" ? "alt" : "file";
  return send(res, 302, "", {
    Location: TARGETS[kind](encodeURIComponent(id)),
    // the browser may keep the answer for a while, so seeking in a long film does not call this function again and again
    "Cache-Control": "private, max-age=900",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
  });
}
