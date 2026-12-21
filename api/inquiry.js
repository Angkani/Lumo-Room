// INQUIRY HANDLER   (address on the site:  /api/inquiry)
// Receives the inquiry from the website and passes it to your Google Form from the server.
// Your Google Form link and its question codes (entry.123...) live in Vercel environment variables, so they are
// never inside the page. Because the server talks to Google, it also knows whether Google really accepted it.
// Settings (Vercel > Project > Settings > Environment Variables):
//   FORM_URL      the Google Form address ending in /formResponse
//   FORM_FIELDS   one line of JSON: {"type":"entry.111","name":"entry.222","email":"entry.333","from":"entry.444","to":"entry.555","purpose":"entry.666","items":"entry.777","details":"entry.888"}
//   FORM_DEBUG    1 while testing (the answer then includes what Google said). Remove it afterwards.
//   ALLOWED_ORIGINS  optional, extra website addresses allowed to send, separated by commas
import { json, readJson, clientIp, sameSite } from "./_lib/http.js";

// details = "Where: ..." line + what the visitor typed. The page lets them type up to CONFIG.inquiry.notesMax (default 600, at most 900),
// so this limit has room for that plus the first line. Anything longer is refused instead of being cut off without telling anyone.
const MAX = { name: 120, email: 160, purpose: 200, items: 1500, details: 1000 };
const TYPES = new Set(["Shoot", "Rental"]);
const hits = new Map(); // ip -> [timestamps]; resets when the server instance restarts, which is fine for a small site
const LIMIT = 5, WINDOW_MS = 10 * 60 * 1000;

function tooMany(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 2000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  return list.length > LIMIT;
}

// plain text only, no control characters; a leading = + - @ is made harmless for spreadsheets
function clean(v, max) {
  let s = String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = " " + s;
  return s;
}

function parseFields() {
  try {
    const f = JSON.parse(process.env.FORM_FIELDS || "{}");
    return f && typeof f === "object" ? f : {};
  } catch {
    return {};
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { ok: false, error: "Method not allowed" });
  }

  const formUrl = String(process.env.FORM_URL || "").trim().replace(/\/viewform.*$/, "/formResponse").replace(/\?.*$/, "");
  const fields = parseFields();
  if (!formUrl || !fields.email) return json(res, 503, { ok: false, error: "The inquiry form is not set up on the server yet." });

  if (!sameSite(req, process.env.ALLOWED_ORIGINS)) return json(res, 403, { ok: false, error: "Not allowed." });
  if (!/application\/json/i.test(String(req.headers["content-type"] || ""))) return json(res, 415, { ok: false, error: "Unsupported type." });
  if (tooMany(clientIp(req))) return json(res, 429, { ok: false, error: "Too many messages from this connection. Please try again in a few minutes." });

  let b;
  try {
    b = await readJson(req);
  } catch (e) {
    return json(res, e && e.code === "TOO_LARGE" ? 413 : 400, { ok: false, error: "Could not read the message." });
  }

  // Robots fill the hidden "website" box or send within a second. Pretend it worked and drop it.
  if (String(b.website || "").trim() || (Number(b.elapsed) >= 0 && Number(b.elapsed) < 2500)) return json(res, 200, { ok: true });

  if (String(b.details == null ? "" : b.details).length > MAX.details) {
    return json(res, 400, { ok: false, error: "The details are too long. Please shorten them and send again." });
  }

  const d = {
    type: clean(b.type, 12),
    name: clean(b.name, MAX.name),
    email: clean(b.email, MAX.email),
    from: clean(b.from, 10),
    to: clean(b.to, 10),
    purpose: clean(b.purpose, MAX.purpose),
    items: clean(b.items, MAX.items),
    details: clean(b.details, MAX.details),
  };
  const date = /^\d{4}-\d{2}-\d{2}$/;
  if (!TYPES.has(d.type)) return json(res, 400, { ok: false, error: "Invalid request." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return json(res, 400, { ok: false, error: "Please enter a valid email so we can reply." });
  if (!date.test(d.from) || (d.to && !date.test(d.to))) return json(res, 400, { ok: false, error: "Please check the dates." });
  if (d.type === "Rental" && (!d.to || d.to < d.from || !d.items)) return json(res, 400, { ok: false, error: "Please check your rental details." });

  const form = new URLSearchParams();
  for (const [key, entry] of Object.entries(fields)) if (entry && d[key] != null) form.set(String(entry), d[key]);
  form.set("fvv", "1");
  form.set("pageHistory", "0");
  form.set("fbzx", String(Date.now()));

  try {
    const g = await fetch(formUrl, {
      method: "POST",
      redirect: "manual",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "Mozilla/5.0 (compatible; LumoInquiry/1.0)" },
      body: form,
      signal: AbortSignal.timeout(9000),
    });
    const ok = g.status === 200;
    const out = { ok };
    if (!ok) out.error = "The form did not accept the message.";
    if (process.env.FORM_DEBUG) {
      const text = (await g.text().catch(() => "")).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      out.debug = { googleStatus: g.status, location: g.headers.get("location") || "", says: text.slice(0, 280) };
    }
    return json(res, ok ? 200 : 502, out);
  } catch {
    return json(res, 502, { ok: false, error: "Could not reach the form." });
  }
}
