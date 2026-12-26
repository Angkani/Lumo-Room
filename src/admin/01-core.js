/* LUMO ADMIN: core helpers.
   Safety rule for this whole folder: pages are built ONLY with h() (document.createElement + textContent).
   Nothing is ever assembled as an HTML string, so text typed by a teammate (or a client name) can never run as code. */
var S = { state: "boot", user: null, csrf: "", config: {}, settings: { recentDays: 60, recentMax: 6 }, publish: {}, missing: [], dirty: false };
var root = document.getElementById("app");

/* The Lumo logo. The build step writes the scrambled picture codes onto <body> (data-logo = for light backgrounds, data-logo-dark = for dark ones,
   data-mono = "1" when the logo is one flat colour). The pictures come from this site's own /m/ address, so the strict page policy still holds.
   No logo set (or it cannot load): the old round "L" mark is shown instead. */
var BRAND = (function () { var d = document.body.dataset || {}; return { logo: d.logo || "", dark: d.logoDark || "", mono: d.mono === "1" }; })();
function brandMark(onDark) {
  var src = onDark ? (BRAND.dark || BRAND.logo) : BRAND.logo;
  var fallback = function () { return h("span", { class: "mark", text: "L" }); };
  if (!src) return fallback();
  // on a dark background: the dark-theme logo if there is one; otherwise a one-colour logo is turned white, and a coloured one sits on a small cream plate so it never disappears
  var cls = "blogo" + (onDark ? (BRAND.dark ? "" : (BRAND.mono ? " inv" : " plate")) : (BRAND.mono ? " blk" : ""));
  var img = h("img", { class: cls, src: "/m/" + encodeURIComponent(src) + "?w=480", alt: "Lumo", draggable: "false" });
  img.addEventListener("error", function () { if (img.parentNode) img.parentNode.replaceChild(fallback(), img); });
  return img;
}
function brandLine(onDark) {
  var m = brandMark(onDark);
  return h("div", { class: "brand" }, m, m.tagName === "IMG" ? h("span", { class: "admtag", text: "Admin" }) : h("span", { text: "Lumo Admin" }));
}

function add(el, k) {
  if (k == null || k === false) return;
  if (Array.isArray(k)) { k.forEach(function (x) { add(el, x); }); return; }
  el.appendChild(k.nodeType ? k : document.createTextNode(String(k)));
}
function h(tag, attrs) {
  var el = document.createElement(tag), late = null;
  attrs = attrs || {};
  Object.keys(attrs).forEach(function (k) {
    var v = attrs[k];
    if (v == null || v === false) return;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
    else if (k === "value") late = v;
    else if (k === "checked" || k === "disabled" || k === "required" || k === "selected" || k === "autofocus") el[k] = !!v;
    else el.setAttribute(k, v === true ? "" : String(v));
  });
  for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
  if (late !== null) el.value = late;
  return el;
}
/* Icons. Thin, rounded, one stroke weight: they take the colour of the text around them. Built with createElementNS (never an HTML string). */
var AIC = {
  up: "M7 14.5l5-5 5 5", down: "M7 9.5l5 5 5-5", left: "M14.5 7l-5 5 5 5", right: "M9.5 7l5 5-5 5",
  x: "M7.5 7.5l9 9M16.5 7.5l-9 9", ext: "M8 16l8-8M9.5 8H16v6.5", plus: "M12 5.5v13M5.5 12h13",
  star: "M12 4.9l2 4.3 4.7.6-3.4 3.3.8 4.7L12 15.5l-4.1 2.3.8-4.7-3.4-3.3 4.7-.6z",
  crop: "M8 4.5V15a1.5 1.5 0 0 0 1.5 1.5H20M4 8h10.5A1.5 1.5 0 0 1 16 9.5V20",
  check: "M6.5 12.5l3.8 3.8 7.2-8",
  clock: "M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM12 8.2v4l2.7 1.7"
};
function aic(name, size) {
  var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "aic aic-" + name); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
  if (size) { s.setAttribute("width", String(size)); s.setAttribute("height", String(size)); }
  p.setAttribute("d", AIC[name] || ""); p.setAttribute("fill", "none"); p.setAttribute("stroke", "currentColor"); p.setAttribute("stroke-width", "1.7"); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round");
  s.appendChild(p);
  return s;
}
/* a button whose label starts with the drawn plus icon */
function withPlus(btn) { if (!btn.querySelector(".aic-plus")) btn.insertBefore(aic("plus", 16), btn.firstChild); return btn; }
function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
function mount(node) { clear(root); root.className = ""; root.appendChild(node); }

var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function fmtDate(iso) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  return m ? (+m[3]) + " " + MONTHS[+m[2] - 1] + " " + m[1] : (iso || "");
}
function ago(iso) {
  if (!iso) return "never";
  var t = typeof iso === "number" ? iso : new Date(iso).getTime(), s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return Math.floor(s / 60) + " min ago";
  if (s < 86400) return Math.floor(s / 3600) + " h ago";
  if (s < 86400 * 30) return Math.floor(s / 86400) + " d ago";
  return new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
function todayISO() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

/* ---- talking to the server */
function api(op, body, again) {
  var payload = {};
  Object.keys(body || {}).forEach(function (k) { payload[k] = body[k]; });
  payload.op = op;
  return fetch("/api/admin", {
    method: "POST", credentials: "same-origin", cache: "no-store",
    headers: { "Content-Type": "application/json", "X-CSRF-Token": S.csrf || "" },
    body: JSON.stringify(payload),
  }).then(function (r) {
    return r.json().catch(function () { return { ok: false, error: "server", message: "The server sent an unexpected answer." }; })
      .then(function (j) { j.status = r.status; return j; });
  }).catch(function () { return { ok: false, error: "network", message: "No connection. Check your internet and try again.", status: 0 }; })
    .then(function (j) {
      // a remembered device signs itself in again quietly (after 2 idle hours, say), then the same request is repeated once
      if (!j.ok && j.error === "auth" && !again && S.state === "ok" && op !== "session") {
        return api("session", {}, true).then(function (s) {
          if (s && s.ok && s.state === "ok" && s.csrf) {
            S.csrf = s.csrf; if (s.user) S.user = s.user; if (s.config) S.config = s.config; if (s.settings) S.settings = s.settings; if (s.publish) S.publish = s.publish;
            return api(op, body, true);
          }
          return endSession(j);
        });
      }
      // a risky action on a remembered device: ask for a fresh authenticator code, then repeat the request once
      if (!j.ok && j.error === "reauth" && !again) {
        return stepUpDialog().then(function (ok) { return ok ? api(op, body, true) : j; });
      }
      if (!j.ok && (j.error === "auth" || j.error === "csrf")) return endSession(j);
      return j;
    });
}
function endSession(j) {
  S.dirty = false; S.state = "anon"; S.user = null; S.csrf = ""; render();
  toast("Your session ended. Please sign in again.", "warn");
  return j;
}
/* "Type a fresh code" window for risky actions. Answers true once the code was accepted. */
function stepUpDialog() {
  return dialog(function (close) {
    var code = h("input", { type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "7", class: "code", "aria-label": "6-digit code", autofocus: true });
    var err = h("p", { class: "err", role: "alert" });
    var go = h("button", { class: "btn primary", type: "submit", text: "Confirm" });
    var form = h("form", { class: "dbody", onsubmit: function (e) {
      e.preventDefault(); err.textContent = ""; busy(go, true, "Checking…");
      api("me.stepup", { code: code.value }, true).then(function (j) {
        busy(go, false);
        if (!j.ok) { err.textContent = j.message || "That code is not right."; code.value = ""; code.focus(); return; }
        close(true);
      });
    } },
      h("h2", { text: "Confirm it is you" }),
      h("p", { text: "This device stays signed in for everyday work. For changes to who can use the admin, type the current 6-digit code from your authenticator app." }),
      code, err,
      h("div", { class: "dbtns" }, h("button", { class: "btn", type: "button", text: "Cancel", onclick: function () { close(false); } }), go));
    return form;
  });
}

/* ---- small UI parts */
var toastBox = h("div", { class: "toasts", role: "status", "aria-live": "polite" });
document.body.appendChild(toastBox);
function toast(msg, kind) {
  var t = h("div", { class: "toast " + (kind || "") , text: msg });
  toastBox.appendChild(t);
  setTimeout(function () { t.classList.add("out"); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300); }, kind === "bad" ? 7000 : 4200);
}

function busy(btn, on, label) {
  if (on) { btn.dataset.label = btn.textContent; btn.disabled = true; btn.textContent = label || "Please wait…"; }
  else { btn.disabled = false; if (btn.dataset.label) btn.textContent = btn.dataset.label; }
}

function field(label, input, hint, name) {
  return h("div", { class: "field", "data-field": name || "" },
    h("label", {}, h("span", { class: "lbl", text: label }), input),
    hint ? h("small", { class: "hint", text: hint }) : null,
    h("small", { class: "ferr", role: "alert" }));
}
function showFieldErrors(form, fields) {
  [].forEach.call(form.querySelectorAll(".field"), function (f) { f.classList.remove("bad"); var e = f.querySelector(".ferr"); if (e) e.textContent = ""; });
  var first = null;
  Object.keys(fields || {}).forEach(function (k) {
    var f = form.querySelector('.field[data-field="' + k + '"]');
    var fe = f && f.querySelector(".ferr");
    if (f && fe) { f.classList.add("bad"); fe.textContent = fields[k]; if (!first) first = f; }
  });
  if (first) { first.scrollIntoView({ block: "center", behavior: "smooth" }); var i = first.querySelector("input,textarea,select"); if (i) i.focus({ preventScroll: true }); }
  return !!first;
}

function dialog(build, cls) {
  var dlg = h("dialog", { class: "dlg" + (cls ? " " + cls : "") });
  var shut = false;
  // the answer is given at once; the window itself fades and shrinks away for a moment before it is removed
  var close = function (v) {
    if (shut) return; shut = true;
    dlg._done && dlg._done(v);
    var gone = function () { try { dlg.close(); } catch (e) { /* already closed */ } if (dlg.parentNode) dlg.parentNode.removeChild(dlg); };
    if (typeof REDUCED !== "undefined" && REDUCED) gone(); else { dlg.classList.add("closing"); setTimeout(gone, 210); }
  };
  dlg.appendChild(build(close));
  dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(false); });
  document.body.appendChild(dlg);
  dlg.showModal();
  return new Promise(function (res) { dlg._done = res; });
}
function confirmBox(o) {
  return dialog(function (close) {
    return h("div", { class: "dbody" },
      h("h2", { text: o.title }), h("p", { text: o.body }),
      h("div", { class: "dbtns" },
        h("button", { class: "btn", type: "button", text: o.cancel || "Cancel", onclick: function () { close(false); } }),
        h("button", { class: "btn " + (o.danger ? "danger" : "primary"), type: "button", text: o.ok || "OK", onclick: function () { close(true); }, autofocus: true })));
  });
}
function copyText(text, okMsg) {
  var done = function () { toast(okMsg || "Copied", "ok"); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { toast("Could not copy. Select the text and copy it by hand.", "warn"); });
  else toast("Select the text and copy it by hand.", "warn");
}
function chip(text, kind) { return h("span", { class: "chip " + (kind || ""), text: text }); }
function previewSrc(tok, w) { return tok ? "/m/" + encodeURIComponent(tok) + "?w=" + (w || 320) : ""; }
