// The one door into the admin: POST /api/admin  with  {"op":"..."}.
// Every request passes the same checks, in this order: same-site -> JSON only -> size limit -> known operation -> signed in?
// -> right step? -> CSRF token -> right role -> run. Anything unexpected becomes a plain "server error" (no details leak).
import { getDb, dbConfigured } from "./db.js";
import { audit } from "./guard.js";
import { readJson, json, clientIp, sameSite } from "./http.js";
import { loadSession, nextStep, STEPUP_MS } from "./session.js";
import { safeEqual } from "./crypto.js";
import { Fail, Bad } from "./validate.js";
import * as A from "./auth-ops.js";
import * as U from "./user-ops.js";
import * as P from "./project-ops.js";
import * as S from "./site-ops.js";
import * as F from "./film-ops.js";
import * as K from "./crew-ops.js";
import * as R from "./rental-ops.js";
import * as H from "./shot-ops.js";
import * as D from "./desk-ops.js";
import * as HM from "./home-ops.js";
import { deskAccess } from "./desk-access.js";

// who may call what:  none = anyone | any = any session | change/mfa/enroll = that exact step | ok = fully signed in | owner = fully signed in + owner
//                     desk = fully signed in + Desk access (an owner, or an editor whose Desk switch is on)
const OPS = {
  "session": ["none", A.opSession],
  "setup.create": ["none", A.opSetupCreate],
  "login": ["none", A.opLogin],
  "logout": ["any", A.opLogout],
  "me.password": ["pw", A.opPassword],
  "me.logoutAll": ["ok", A.opLogoutAll],
  "me.devices": ["ok", A.opDevices],
  "me.forgetDevice": ["ok", A.opForgetDevice],
  "me.stepup": ["ok", A.opStepUp],
  "mfa.verify": ["mfa", A.opMfaVerify],
  "mfa.enroll.start": ["enroll", A.opEnrollStart],
  "mfa.enroll.confirm": ["enroll", A.opEnrollConfirm],
  "home.get": ["ok", HM.opHomeGet],
  "projects.list": ["ok", P.opProjectsList],
  "projects.get": ["ok", P.opProjectsGet],
  "projects.save": ["ok", P.opProjectsSave],
  "projects.setStatus": ["ok", P.opProjectsSetStatus],
  "projects.setHighlight": ["ok", P.opProjectsSetHighlight],
  "projects.delete": ["owner", P.opProjectsDelete],
  "photos.resolve": ["ok", P.opPhotosResolve],
  "projects.shot": ["ok", H.opProjectsShot],
  "films.list": ["ok", F.opFilmsList],
  "films.save": ["ok", F.opFilmsSave],
  "films.setStatus": ["ok", F.opFilmsSetStatus],
  "films.delete": ["owner", F.opFilmsDelete],
  "films.feature": ["ok", F.opProjectFilmFeature],
  "films.top": ["ok", F.opFilmsTop],
  "crew.get": ["ok", K.opCrewGet],
  "crew.save": ["ok", K.opCrewSave],
  "rental.get": ["ok", R.opRentalGet],
  "rental.save": ["ok", R.opRentalSave],
  "rental.delete": ["owner", R.opRentalDelete],
  "rental.reorder": ["ok", R.opRentalReorder],
  "rental.settings": ["ok", R.opRentalSettings],
  "rental.renameCat": ["ok", R.opRentalRenameCat],
  "brands.get": ["ok", F.opBrandsGet],
  "brands.save": ["ok", F.opBrandsSave],
  "drive.folder": ["ok", S.opDriveFolder],
  "audit.list": ["ok", S.opAuditList],
  "publish.status": ["ok", S.opPublishStatus],
  "publish": ["ok", S.opPublish],
  "settings.save": ["owner", S.opSettingsSave],
  "users.list": ["owner", U.opUsersList],
  "users.create": ["owner", U.opUsersCreate],
  "users.setRole": ["owner", U.opUsersSetRole],
  "users.setDesk": ["owner", U.opUsersSetDesk],
  "users.setDisabled": ["owner", U.opUsersSetDisabled],
  "users.resetPassword": ["owner", U.opUsersResetPassword],
  "users.resetMfa": ["owner", U.opUsersResetMfa],
  "users.delete": ["owner", U.opUsersDelete],
  // the Desk (receipts and quotations): owners fully; editors with Desk access in a limited way (the limits are enforced inside desk-ops.js)
  "desk.load": ["desk", D.opDeskLoad],
  "desk.save": ["desk", D.opDeskSave],
  "desk.logs": ["owner", D.opDeskLogs],
  "desk.img": ["owner", D.opDeskImg],
  "desk.reset": ["owner", D.opDeskReset],
};

// what a quietly signed-in (remembered) device may only do after typing a fresh authenticator code: managing other people's access
const NEEDS_FRESH_CODE = new Set(["users.create", "users.setRole", "users.setDesk", "users.setDisabled", "users.resetPassword", "users.resetMfa", "users.delete", "desk.reset"]);

function sameOrigin(req) {
  const site = String(req.headers["sec-fetch-site"] || "");
  if (site && site !== "same-origin") return false; // the browser itself says this request came from another website
  return sameSite(req);
}

export async function handleAdmin(req, res) {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Referrer-Policy", "no-referrer");
  try {
    if (req.method !== "POST") { res.setHeader("Allow", "POST"); return json(res, 405, { ok: false, error: "method" }); }
    if (!sameOrigin(req)) return json(res, 403, { ok: false, error: "origin" });
    if (!/^application\/json\b/i.test(String(req.headers["content-type"] || ""))) return json(res, 415, { ok: false, error: "content_type" });

    let body;
    try { body = await readJson(req, 128 * 1024); } catch (e) { return json(res, e && e.code === "TOO_LARGE" ? 413 : 400, { ok: false, error: "bad_json" }); }
    if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.op !== "string" || !Object.hasOwn(OPS, body.op)) return json(res, 400, { ok: false, error: "bad_op" });

    // is the server set up at all? (names of missing settings only, never their values)
    const secret = (process.env.ADMIN_SECRET || "").trim();
    const missing = [];
    if (!dbConfigured()) missing.push("MONGODB_URI");
    if (secret.length < 32) missing.push("ADMIN_SECRET");
    if (missing.length) {
      if (body.op === "session") return json(res, 200, { ok: true, state: "config", missing });
      return json(res, 503, { ok: false, error: "config", message: "The admin is not configured yet. See README-SETUP." });
    }

    const [need, fn] = OPS[body.op];
    const ctx = { req, res, db: null, ip: clientIp(req), secret, user: null, sess: null };
    ctx.db = await getDb();

    const found = await loadSession(ctx.db, req);
    if (found) { ctx.user = found.user; ctx.sess = found.sess; }

    if (need !== "none") {
      if (!ctx.sess) return json(res, 401, { ok: false, error: "auth", message: "Please sign in." });
      // every request that uses a session must carry its secret CSRF token (a website that tricks your browser cannot know it)
      if (typeof req.headers["x-csrf-token"] !== "string" || !safeEqual(req.headers["x-csrf-token"], ctx.sess.csrf)) return json(res, 403, { ok: false, error: "csrf", message: "Session check failed. Reload the page." });
      const step = nextStep(ctx.user, ctx.sess);
      const allowed = need === "any" || (need === "pw" ? step === "change" || step === "ok" : need === "ok" || need === "owner" || need === "desk" ? step === "ok" : step === need);
      if (!allowed) return json(res, 403, { ok: false, error: "step", message: "Finish signing in first.", state: step });
      if (need === "owner" && ctx.user.role !== "owner") {
        await audit(ctx.db, ctx, "denied", body.op);
        return json(res, 403, { ok: false, error: "role", message: "Only owners can do that." });
      }
      if (need === "desk" && !deskAccess(ctx.user)) {
        await audit(ctx.db, ctx, "denied", body.op);
        return json(res, 403, { ok: false, error: "role", message: "You do not have access to the Desk. Ask an owner." });
      }
    }

    if (ctx.sess && ctx.sess.viaDevice && NEEDS_FRESH_CODE.has(body.op) && Date.now() - (ctx.sess.stepUpAt || 0) > STEPUP_MS) {
      return json(res, 403, { ok: false, error: "reauth", message: "For safety, type a fresh code from your authenticator app first." });
    }

    const out = await fn(ctx, body);
    return json(res, 200, { ok: true, ...out });
  } catch (e) {
    if (e instanceof Fail) return json(res, e.status, { ok: false, error: e.code, message: e.message, ...(e.extra || {}) });
    if (e instanceof Bad) return json(res, e.status || 400, { ok: false, error: "bad_input", message: e.message, field: e.field || "", fields: e.fields || undefined });
    if (e && (e.code === "NO_DB" || /Mongo|ECONN|ENOTFOUND|timed out|Server selection/i.test(String(e.name) + String(e.message)))) {
      console.error("[admin] database problem:", e.name, String(e.message).slice(0, 200));
      return json(res, 503, { ok: false, error: "db", message: "Cannot reach the database right now. Check README-SETUP (Atlas network access and connection string)." });
    }
    console.error("[admin] unexpected error:", e && e.stack ? e.stack.split("\n").slice(0, 3).join(" | ") : e);
    return json(res, 500, { ok: false, error: "server", message: "Something went wrong on the server." });
  }
}
