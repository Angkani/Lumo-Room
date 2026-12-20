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

export function sealId(id, secret) {
  const { key, ivKey } = keys(secret);
  const iv = createHmac("sha256", ivKey).update(id).digest().subarray(0, 12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(id, "utf8"), cipher.final()]);
  return PREFIX + Buffer.concat([iv, body, cipher.getAuthTag()]).toString("base64url");
}

export function openToken(token, secret) {
  if (typeof token !== "string" || !token.startsWith(PREFIX) || token.length > 220 || !secret) return "";
  try {
    const raw = Buffer.from(token.slice(PREFIX.length), "base64url");
    if (raw.length < 12 + 16 + 10) return "";
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(raw.length - 16);
    const body = raw.subarray(12, raw.length - 16);
    const decipher = createDecipheriv("aes-256-gcm", keys(secret).key, iv);
    decipher.setAuthTag(tag);
    const id = Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
    return /^[\w-]{10,80}$/.test(id) ? id : "";
  } catch {
    return "";
  }
}

// Same rules the browser used to find the ID inside a Drive link.
export function driveId(value) {
  const u = String(value || "");
  const m = u.match(/\/d\/([\w-]{10,})/) || u.match(/[?&]id=([\w-]{10,})/) || u.match(/^([\w-]{20,})$/);
  return m ? m[1] : "";
}
