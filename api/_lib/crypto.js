// Password hashing, random tokens and small encryption helpers for the admin. Only Node's built-in crypto is used.
import { scrypt, randomBytes, createHash, createHmac, timingSafeEqual, createCipheriv, createDecipheriv } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
// scrypt is slow and memory hungry on purpose, so stolen password hashes are very expensive to crack.
const COST = { N: 32768, r: 8, p: 1 };
const MAXMEM = 96 * 1024 * 1024;

const hmac = (secret, label) => createHmac("sha256", secret).update(label).digest();

// The "pepper" lives only in the server's environment (ADMIN_SECRET), never in the database.
// A stolen database alone is therefore not enough to crack a single password.
function prehash(password, secret) {
  return createHmac("sha256", hmac(secret, "lumo/admin/pepper")).update(String(password).normalize("NFKC")).digest();
}

export async function hashPassword(password, secret) {
  const salt = randomBytes(16);
  const dk = await scryptAsync(prehash(password, secret), salt, 32, { ...COST, maxmem: MAXMEM });
  return `scrypt$${COST.N}$${COST.r}$${COST.p}$${salt.toString("base64url")}$${dk.toString("base64url")}`;
}

export async function verifyPassword(password, stored, secret) {
  try {
    const [alg, N, r, p, salt, hash] = String(stored).split("$");
    if (alg !== "scrypt") return false;
    const n = Number(N), rr = Number(r), pp = Number(p);
    if (!(n >= 1024 && n <= 131072 && rr >= 1 && rr <= 16 && pp >= 1 && pp <= 4)) return false;
    const expected = Buffer.from(hash, "base64url");
    const dk = await scryptAsync(prehash(password, secret), Buffer.from(salt, "base64url"), expected.length, { N: n, r: rr, p: pp, maxmem: MAXMEM });
    return dk.length === expected.length && timingSafeEqual(dk, expected);
  } catch {
    return false;
  }
}

export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");
export const randomHex = (bytes = 12) => randomBytes(bytes).toString("hex");
export const sha256 = (s) => createHash("sha256").update(String(s)).digest("hex");

// constant-time string comparison (hashes both sides first so the length cannot leak)
export function safeEqual(a, b) {
  const x = createHash("sha256").update(String(a)).digest();
  const y = createHash("sha256").update(String(b)).digest();
  return timingSafeEqual(x, y);
}

// Encrypts small secrets (the authenticator-app secret) before they go into the database.
export function encrypt(plain, secret) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", hmac(secret, "lumo/admin/enc"), iv);
  const body = Buffer.concat([c.update(String(plain), "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), body.toString("base64url")].join(".");
}

export function decrypt(blob, secret) {
  try {
    const [v, iv, tag, body] = String(blob).split(".");
    if (v !== "v1") return "";
    const d = createDecipheriv("aes-256-gcm", hmac(secret, "lumo/admin/enc"), Buffer.from(iv, "base64url"));
    d.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([d.update(Buffer.from(body, "base64url")), d.final()]).toString("utf8");
  } catch {
    return "";
  }
}

// Recovery codes and temporary passwords use an alphabet without look-alike characters (no 0/O, 1/l/I).
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function randomCode(len) {
  const bytes = randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}
export const recoveryCode = () => randomCode(4) + "-" + randomCode(4);
export const tempPassword = () => [randomCode(5), randomCode(5), randomCode(5)].join("-");
export const hashRecovery = (code, secret) => createHmac("sha256", hmac(secret, "lumo/admin/recovery")).update(String(code).toUpperCase().replace(/[^A-Z0-9]/g, "")).digest("hex");
