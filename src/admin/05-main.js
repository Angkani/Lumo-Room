/* LUMO ADMIN: page frame, navigation and start-up. */
function refreshPublish() {
  api("publish.status").then(function (j) { if (j.ok) { S.publish = j.publish; S.settings = j.settings || S.settings; paintPublish(); } });
}
var pubHost = null;
function paintPublish() {
  if (!pubHost) return;
  clear(pubHost);
  var p = S.publish || {};
  var btn = h("button", { class: "btn " + (p.pending ? "primary" : ""), type: "button", text: p.pending ? "Publish changes" : "Publish again", disabled: !S.config.publish, title: S.config.publish ? "" : "Publishing is not connected yet (see README-SETUP)",
    onclick: function () {
      confirmBox({ title: "Publish to the website?", body: "The site rebuilds with everything marked Published. It is live in about a minute.", ok: "Publish" }).then(function (y) {
        if (!y) return;
        busy(btn, true, "Starting…");
        api("publish").then(function (j) { if (j.ok) { S.publish = j.publish; toast("Publishing started. Live in about a minute.", "ok"); } else toast(j.message || "Could not publish.", "bad"); paintPublish(); });
      });
    } });
  pubHost.appendChild(h("span", { class: "pubstat" + (p.pending ? " pending" : ""), text: p.pending ? "Unpublished changes" : (p.lastPublishAt ? "Published " + ago(p.lastPublishAt) + (p.lastPublishBy ? " by " + p.lastPublishBy : "") : "Not published from here yet") }));
  pubHost.appendChild(btn);
}

var ROUTES = null;
function render() {
  if (S.state === "boot") return;
  if (S.state === "config") return mount(viewConfig());
  if (S.state === "setup") return mount(viewSetup());
  if (S.state === "setup-closed") return mount(viewSetupClosed());
  if (S.state === "anon") return mount(viewLogin());
  if (S.state === "change") return mount(viewChange());
  if (S.state === "enroll") return mount(viewEnroll());
  if (S.state === "mfa") return mount(viewMfa());
  if (S.state === "recovery") return;
  if (S.state === "ok") return shell();
}

// Website · Admin · Desk: one small switch to jump between the three parts of Lumo. The pill glides to whatever you point at; the page fades out and the next one fades in.
// (Links to /admin and /desk exist ONLY inside these two private pages, never on the public website.)
function hopBar(here) {
  var parts = [["/", "Website", "site"], ["/admin", "Admin", "admin"]].concat(S.user.desk ? [["/desk", "Desk", "desk"]] : []);
  var at = 0; parts.forEach(function (p, i) { if (p[2] === here) at = i; });
  return h("nav", { class: "hop n" + parts.length + " at" + at, "aria-label": "Switch between the website, the admin and the desk" },
    h("span", { class: "hoppill", "aria-hidden": "true" }),
    parts.map(function (p) { return h("a", { href: p[0], class: p[2] === here ? "on" : "", "aria-current": p[2] === here ? "page" : null, text: p[1], onclick: hopGo }); }));
}
function hopGo(e) {
  var a = e.currentTarget, href = a.getAttribute("href");
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if (a.classList.contains("on")) return;
  if (S.dirty) { if (!window.confirm("You have unsaved changes. Leave this page and lose them?")) return; S.dirty = false; }
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add(href === "/" ? "leave-all" : "leave");
  setTimeout(function () { location.href = href; }, calm ? 0 : 190);
}
window.addEventListener("pageshow", function (e) { if (e.persisted) document.documentElement.classList.remove("leave", "leave-all"); });

var viewHost = null;
function shell() {
  var owner = S.user.role === "owner";
  var nav = h("nav", { class: "nav", "aria-label": "Main" });
  var items = [["#/projects", "Projects"], ["#/films", "Films"], ["#/brands", "Brands"], ["#/crew", "Behind the Lens"], ["#/rental", "Rental"]].concat(owner ? [["#/team", "Team"]] : []).concat([["#/activity", "Activity"]]).concat(owner ? [["#/settings", "Settings"]] : []).concat([["#/account", "My account"]]);
  items.forEach(function (it) { nav.appendChild(h("a", { href: it[0], "data-r": it[0], text: it[1] })); });
  pubHost = h("div", { class: "pub" });
  viewHost = h("main", { class: "view", id: "view", tabindex: "-1" });
  mount(h("div", { class: "shell" },
    h("aside", { class: "sidebar" }, brandLine(true), hopBar("admin"), nav,
      h("div", { class: "who" }, h("b", { text: S.user.name }), h("small", { text: S.user.role === "owner" ? "Owner" : "Editor" }), h("button", { class: "linkbtn light", type: "button", text: "Sign out", onclick: signOut }))),
    h("div", { class: "content" }, h("header", { class: "topbar" }, h("span", { class: "grow" }), pubHost), viewHost)));
  paintPublish();
  route();
}

function route() {
  if (S.state !== "ok" || !viewHost) return;
  var hash = location.hash.replace(/^#/, "") || "/projects";
  var m, id = null, fn = null;
  if (hash === "/projects") fn = viewProjectList;
  else if (hash === "/projects/new") fn = function (host) { viewProjectForm(host, null); };
  else if ((m = /^\/projects\/([a-f0-9]{24})$/.exec(hash))) { id = m[1]; fn = function (host) { viewProjectForm(host, id); }; }
  else if (hash === "/films") fn = viewFilmList;
  else if (hash === "/films/new") fn = function (host) { viewFilmForm(host, null); };
  else if ((m = /^\/films\/([a-f0-9]{24})$/.exec(hash))) { id = m[1]; fn = function (host) { viewFilmForm(host, id); }; }
  else if (hash === "/brands") fn = viewBrands;
  else if (hash === "/crew") fn = viewCrew;
  else if (hash === "/rental") fn = viewRental;
  else if (hash === "/team" && S.user.role === "owner") fn = viewTeam;
  else if (hash === "/settings" && S.user.role === "owner") fn = viewSettings;
  else if (hash === "/activity") fn = viewActivity;
  else if (hash === "/account") fn = viewAccount;
  else { location.hash = "#/projects"; return; }
  S.dirty = false;
  [].forEach.call(document.querySelectorAll(".nav a"), function (a) { var r = a.getAttribute("data-r").slice(1); a.classList.toggle("on", hash === r || hash.indexOf(r + "/") === 0); });
  // each screen gets its own box: a slow screen that finishes loading after the person moved on writes into a box nobody sees any more
  viewHost.classList.toggle("wide", hash === "/projects"); closeMenu(false); var page = h("div", { class: "page" + (hash === "/settings" || hash === "/account" ? " cards" : "") }); var again = S.shownHash === hash; S.shownHash = hash; clear(viewHost); viewHost.appendChild(page); fn(page); if (!again) stagger(page); window.scrollTo(0, 0); requestAnimationFrame(moveNavMarker);
}

var lastHash = location.hash;
window.addEventListener("hashchange", function () {
  if (S.dirty && !window.confirm("You have unsaved changes. Leave this page and lose them?")) { history.replaceState(null, "", lastHash || "#/projects"); return; }
  lastHash = location.hash; S.dirty = false; route();
});
window.addEventListener("beforeunload", function (e) { if (S.dirty) { e.preventDefault(); e.returnValue = ""; } });

api("session").then(function (j) {
  if (!j.ok) { mount(authCard("Cannot load", "", h("p", { class: "err", text: j.message || "Could not reach the server." }))); return; }
  applySession(j);
});
