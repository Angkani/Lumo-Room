// Tiny helpers shared by the handlers. (Files that start with _ are not public addresses.)

export function send(res, status, body, headers = {}) {
  res.statusCode = status;
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(body);
}

export function json(res, status, data) {
  send(res, status, JSON.stringify(data), {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
}

export async function readJson(req, limit = 16 * 1024) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  let raw = "";
  if (typeof req.body === "string") raw = req.body;
  else {
    let size = 0;
    const chunks = [];
    for await (const c of req) {
      size += c.length;
      if (size > limit) throw Object.assign(new Error("too large"), { code: "TOO_LARGE" });
      chunks.push(c);
    }
    raw = Buffer.concat(chunks).toString("utf8");
  }
  if (raw.length > limit) throw Object.assign(new Error("too large"), { code: "TOO_LARGE" });
  return raw ? JSON.parse(raw) : {};
}

export function clientIp(req) {
  const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return fwd || String(req.headers["x-real-ip"] || "") || (req.socket && req.socket.remoteAddress) || "unknown";
}

// true when the browser says the request comes from this same website
export function sameSite(req, extraAllowed = "") {
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").toLowerCase();
  const allowed = new Set([host].concat(String(extraAllowed).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean)));
  const src = req.headers.origin || req.headers.referer || "";
  if (!src) return true; // no header at all: let the other checks decide
  try {
    return allowed.has(new URL(src).host.toLowerCase());
  } catch {
    return false;
  }
}
