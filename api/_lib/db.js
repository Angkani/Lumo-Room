// MongoDB Atlas connection. One connection is kept and reused between requests while the server stays warm.
// __useDb() is only for the automated tests (they plug in an in-memory stand-in so no real database is needed).
import { MongoClient } from "mongodb";

let fake = null;
let clientPromise = null;
let indexed = false;

export function __useDb(db) { fake = db; indexed = !!db; }

export const dbConfigured = () => !!fake || !!(process.env.MONGODB_URI || "").trim();

export async function getDb() {
  if (fake) return fake;
  const uri = (process.env.MONGODB_URI || "").trim();
  if (!uri) throw Object.assign(new Error("MONGODB_URI is not set"), { code: "NO_DB" });
  if (!clientPromise) {
    const client = new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000, connectTimeoutMS: 8000, appName: "lumo-admin" });
    clientPromise = client.connect().catch((e) => { clientPromise = null; throw e; });
  }
  const client = await clientPromise;
  const db = client.db((process.env.MONGODB_DB || "lumo").trim());
  if (!indexed) {
    indexed = true;
    await ensureIndexes(db);
  }
  return db;
}

export async function closeDb() {
  if (clientPromise) {
    const c = await clientPromise.catch(() => null);
    clientPromise = null;
    indexed = false;
    if (c) await c.close().catch(() => {});
  }
}

// Indexes keep lookups fast and make duplicates impossible (one email, one project address).
// The "expire" ones just tidy old data away; expiry is also checked in code, so they are not what protects anything.
export async function ensureIndexes(db) {
  const jobs = [
    ["users", { email: 1 }, { unique: true }],
    ["projects", { slug: 1 }, { unique: true }],
    ["projects", { status: 1, date: -1 }, {}],
    ["gear", { id: 1 }, { unique: true }],
    ["sessions", { expireAt: 1 }, { expireAfterSeconds: 0 }],
    ["sessions", { uid: 1 }, {}],
    ["devices", { th: 1 }, { unique: true }],
    ["devices", { expireAt: 1 }, { expireAfterSeconds: 0 }],
    ["attempts", { exp: 1 }, { expireAfterSeconds: 0 }],
    ["audit", { at: 1 }, { expireAfterSeconds: 400 * 86400 }],
    ["deskdocs", { div: 1, type: 1, prefix: 1, no: 1 }, {}],
    ["desklogs", { exp: 1 }, { expireAfterSeconds: 0 }],
    ["desklogs", { t: -1 }, {}],
  ];
  await Promise.all(jobs.map(([c, key, opt]) => db.collection(c).createIndex(key, opt).catch((e) => console.error("[admin] index:", c, e.message))));
}
