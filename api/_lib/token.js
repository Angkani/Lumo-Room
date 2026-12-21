// Turns a Google Drive file ID into a scrambled code and back.
// Used by build.mjs (to scramble the IDs in your content) and api/m.js (to unscramble them on the server).
// Same ID + same secret = same code every time, so browsers can cache the pictures.
// Without MEDIA_SECRET nobody can turn a code back into an ID.
import { createHmac, createCipheriv, createDecipheriv } from "node:crypto";

const PREFIX = "m~";

function keys(secret) {
  return {
    key: createHmac("sha256", secret).update("lumo/media/key").digest(),
    ivKey: createHmac("sha256", secret).update("lumo/media/iv").digest(),
  };
}

function seal(text, secret) {
  const { key, ivKey } = keys(secret);
  const iv = createHmac("sha256", ivKey).update(text).digest().subarray(0, 12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return PREFIX + Buffer.concat([iv, body, cipher.getAuthTag()]).toString("base64url");
}
export function sealId(id, secret) { return seal(id, secret); }

// ---- a photo with a crop: the "code" also carries the crop, so every place on the site that shows the photo shows the cropped version
// A crop is four fractions of the picture (left, top, width, height), each between 0 and 1, e.g. 0.1,0.05,0.6,0.9
const CROP_TXT = /^([\w-]{10,80})@(\d(?:\.\d{1,4})?),(\d(?:\.\d{1,4})?),(\d(?:\.\d{1,4})?),(\d(?:\.\d{1,4})?)$/;
export const MIN_CROP = 0.05;
export function cropOk(c) {
  return Array.isArray(c) && c.length === 4 && c.every((n) => Number.isFinite(n) && n >= 0 && n <= 1)
    && c[2] >= MIN_CROP && c[3] >= MIN_CROP && c[0] + c[2] <= 1.0001 && c[1] + c[3] <= 1.0001;
}
const f4 = (n) => String(Math.round(n * 10000) / 10000);
export const cropText = (c) => c.map(f4).join(",");
// "<id>@x,y,w,h" (how the catalog hands a cropped photo to the build) -> { id, crop } ; a plain Drive link or ID -> { id, crop: null }
export function splitMedia(value) {
  const m = CROP_TXT.exec(String(value || ""));
  if (m) { const crop = m.slice(2).map(Number); return cropOk(crop) ? { id: m[1], crop } : { id: "", crop: null }; }
  return { id: driveId(value), crop: null };
}
export function sealMedia(value, secret) {
  const { id, crop } = splitMedia(value);
  if (!id) return "";
  return seal(crop ? id + "@" + cropText(crop) : id, secret);
}
export function openMedia(token, secret) {
  const t = openText(token, secret);
  const m = CROP_TXT.exec(t);
  if (m) { const crop = m.slice(2).map(Number); return cropOk(crop) ? { id: m[1], crop } : { id: "", crop: null }; }
  return { id: /^[\w-]{10,80}$/.test(t) ? t : "", crop: null };
}

function openText(token, secret) {
  if (typeof token !== "string" || !token.startsWith(PREFIX) || token.length > 260 || !secret) return "";
  try {
    const raw = Buffer.from(token.slice(PREFIX.length), "base64url");
    if (raw.length < 12 + 16 + 10) return "";
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(raw.length - 16);
    const body = raw.subarray(12, raw.length - 16);
    const decipher = createDecipheriv("aes-256-gcm", keys(secret).key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}
// the Drive ID behind a plain code (films, logos). A code that carries a crop is for pictures only, and is opened with openMedia.
export function openToken(token, secret) {
  const id = openText(token, secret);
  return /^[\w-]{10,80}$/.test(id) ? id : "";
}

// A link on a Google address (Drive, Docs, googleusercontent). Links on any other website are never treated as Drive links,
// even if they happen to contain "/d/something" (a logo from a web link keeps its own address).
export const GOOGLE_URL = /^https?:\/\/([\w-]+\.)*(google\.com|googleusercontent\.com)(\/|$|\?|#)/i;
// Same rules the browser used to find the ID inside a Drive link.
export function driveId(value) {
  const u = String(value || "");
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(u) && !GOOGLE_URL.test(u)) return "";
  const m = u.match(/\/d\/([\w-]{10,})/) || u.match(/[?&]id=([\w-]{10,})/) || u.match(/^([\w-]{20,})$/);
  return m ? m[1] : "";
}
