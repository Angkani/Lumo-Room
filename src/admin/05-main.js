/* LUMO ADMIN: page frame, navigation and start-up. */
function refreshPublish() {
  api("publish.status").then(function (j) { if (j.ok) { S.publish = j.publish; S.settings = j.settings || S.settings; paintPublish(); } });
}
var pubHost = null, homePubPaint = null;
// "Publish": asks first, then rebuilds the website. Shared by the top bar and the Home page.
function doPublish(btn) {
  confirmBox({ title: "Publish to the website?", body: "The site rebuilds with everything marked Published. It is live in about a minute.", ok: "Publish" }).then(function (y) {
    if (!y) return;
    busy(btn, true, "Starting…");
    api("publish").then(function (j) { if (j.ok) { S.publish = j.publish; toast("Publishing started. Live in about a minute.", "ok"); } else toast(j.message || "Could not publish.", "bad"); paintPublish(); });
  });
}
function paintPublish() {
  if (homePubPaint) homePubPaint();
  if (!pubHost) return;
  clear(pubHost);
  var p = S.publish || {};
  var btn = h("button", { class: "btn " + (p.pending ? "primary" : ""), type: "button", text: p.pending ? "Publish changes" : "Publish again", disabled: !S.config.publish, title: S.config.publish ? "" : "Publishing is not connected yet (see README-SETUP)", onclick: function () { doPublish(btn); } });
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
// The side menu follows the work: Home first, then what is shown on the website, then the business side, then the studio's own housekeeping.
function menuGroups() {
  var owner = S.user.role === "owner";
  var g = [
    [null, [["#/home", "Home", "What is waiting, what changed, and where to start"]]],
    ["Website", [["#/projects", "Projects", "Albums and galleries (the catalog)"], ["#/films", "Films", "Films on the Films page and the Home strip"], ["#/brands", "Brands", "The rolling logo strip above the footer"], ["#/crew", "Behind the Lens", "The crew page"], ["#/rental", "Rental gear", "The equipment you rent out"]]],
  ];
  if (S.user.desk) g.push(["Business", [["/desk", "Desk", "Quotations, invoices, receipts and payments"]]]);
  g.push(["Studio", [owner ? ["#/team", "Team", "Who can sign in, and what they can do"] : null, ["#/activity", "Activity", "Who did what"], owner ? ["#/settings", "Site settings", "Rules for the Recently delivered bar"] : null].filter(Boolean)]);
  return g;
}
var CRUMBS = { "/home": ["", "Home"], "/projects": ["Website", "Projects"], "/films": ["Website", "Films"], "/brands": ["Website", "Brands"], "/crew": ["Website", "Behind the Lens"], "/rental": ["Website", "Rental gear"], "/team": ["Studio", "Team"], "/activity": ["Studio", "Activity"], "/settings": ["Studio", "Site settings"], "/account": ["Studio", "My account"] };
var crumbEl = null;

function shell() {
  var nav = h("nav", { class: "nav", "aria-label": "Main" });
  menuGroups().forEach(function (g) {
    if (g[0]) nav.appendChild(h("div", { class: "navlbl", text: g[0] }));
    g[1].forEach(function (it) { nav.appendChild(h("a", { href: it[0], "data-r": it[0], title: it[2], text: it[1], onclick: it[0].charAt(0) === "/" ? hopGo : null })); });
  });
  pubHost = h("div", { class: "pub" });
  crumbEl = h("span", { class: "crumb" });
  viewHost = h("main", { class: "view", id: "view", tabindex: "-1" });
  mount(h("div", { class: "shell" },
    h("aside", { class: "sidebar" }, h("a", { class: "brandlink", href: "#/home", "aria-label": "Home" }, brandLine(true)), hopBar("admin"), nav,
      h("div", { class: "who" }, h("b", { text: S.user.name }), h("small", { text: S.user.role === "owner" ? "Owner" : "Editor" }),
        h("span", { class: "whoacts" }, h("a", { class: "acctlink", href: "#/account", "data-r": "#/account", text: "My account" }), h("button", { class: "linkbtn light", type: "button", text: "Sign out", onclick: signOut })))),
    h("div", { class: "content" }, h("header", { class: "topbar" }, crumbEl, h("span", { class: "grow" }), pubHost), viewHost)));
  paintPublish();
  route();
}

function route() {
  if (S.state !== "ok" || !viewHost) return;
  var hash = location.hash.replace(/^#/, "") || "/home";
  var m, id = null, fn = null;
  if (hash === "/home") fn = viewHome;
  else if (hash === "/projects") fn = viewProjectList;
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
  else { location.hash = "#/home"; return; }
  S.dirty = false;
  homePubPaint = null;
  var cr = CRUMBS["/" + hash.split("/")[1]] || ["", ""];
  if (crumbEl) { clear(crumbEl); if (cr[0]) crumbEl.appendChild(h("span", { class: "cr0", text: cr[0] })); crumbEl.appendChild(h("b", { text: cr[1] })); }
  [].forEach.call(document.querySelectorAll(".nav a, .acctlink"), function (a) { var r = a.getAttribute("data-r").slice(1); a.classList.toggle("on", hash === r || hash.indexOf(r + "/") === 0); });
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
