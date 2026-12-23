/* LUMO ADMIN: project list and project form. */
var PL = { items: [], recentNow: [], cats: [], tags: [], q: "", status: "all", loaded: false, sel: "", tab: "site", dev: "desktop", full: {}, shots: {} };

var STATUS_TXT = { draft: "Draft", published: "Published", archived: "Archived" };
var RECENT_TXT = { auto: "Auto", always: "Always", never: "Never" };

/* the small status chips shown in the list and at the top of the preview */
function flagChips(p) {
  var live = PL.recentNow.indexOf(p.slug) >= 0;
  return [
    chip(STATUS_TXT[p.status] || p.status, p.status),
    live ? chip("On Recent bar", "live") : null,
    p.recent !== "auto" ? chip("Recent: " + RECENT_TXT[p.recent], "soft") : null,
    p.highlight ? chip("Highlight", "gold") : null,
    p.videoCount ? chip(p.videoCount + (p.videoCount === 1 ? " film" : " films"), "film") : null,
  ];
}
function openNewTab(url) { window.open(url, "_blank", "noopener,noreferrer"); }

/* ---- the ⋯ menu beside each project: one menu element, moved to whichever button opened it */
var MENU = { el: null, btn: null, off: null };
function closeMenu(refocus) {
  if (!MENU.el) return;
  var btn = MENU.btn;
  if (MENU.off) MENU.off();
  if (MENU.el.parentNode) MENU.el.parentNode.removeChild(MENU.el);
  if (btn) btn.setAttribute("aria-expanded", "false");
  MENU.el = MENU.btn = MENU.off = null;
  if (refocus && btn && btn.isConnected) btn.focus();
}
function openMenu(btn, items) {
  if (MENU.btn === btn) { closeMenu(true); return; }
  closeMenu(false);
  var el = h("div", { class: "pmenu", role: "menu", "aria-label": "Project options" });
  items.forEach(function (it) {
    if (it === "-") { el.appendChild(h("div", { class: "msep", role: "separator" })); return; }
    el.appendChild(h("button", { class: "mi" + (it.danger ? " danger" : ""), type: "button", role: "menuitem", onclick: function () { closeMenu(false); it.run(); } }, h("span", { text: it.label }), it.ext ? aic("ext", 14) : null));
  });
  document.body.appendChild(el);
  btn.setAttribute("aria-expanded", "true");
  var r = btn.getBoundingClientRect(), w = el.offsetWidth, ht = el.offsetHeight;
  var left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w));
  var top = r.bottom + 4; if (top + ht > window.innerHeight - 8) top = Math.max(8, r.top - ht - 4);
  el.style.left = left + "px"; el.style.top = top + "px";
  var btns = [].slice.call(el.querySelectorAll(".mi"));
  var onDown = function (e) { if (!el.contains(e.target) && !btn.contains(e.target)) closeMenu(false); };
  var onKey = function (e) {
    var i = btns.indexOf(document.activeElement);
    if (e.key === "Escape") { e.preventDefault(); closeMenu(true); }
    else if (e.key === "ArrowDown") { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
    else if (e.key === "Home") { e.preventDefault(); btns[0].focus(); }
    else if (e.key === "End") { e.preventDefault(); btns[btns.length - 1].focus(); }
    else if (e.key === "Tab") closeMenu(false);
  };
  var onAway = function () { closeMenu(false); };
  document.addEventListener("mousedown", onDown, true);
  document.addEventListener("keydown", onKey, true);
  window.addEventListener("scroll", onAway, true);
  window.addEventListener("resize", onAway);
  MENU.el = el; MENU.btn = btn;
  MENU.off = function () { document.removeEventListener("mousedown", onDown, true); document.removeEventListener("keydown", onKey, true); window.removeEventListener("scroll", onAway, true); window.removeEventListener("resize", onAway); };
  if (btns[0]) btns[0].focus();
}

/* ---- the preview panel on the right of the Projects page */
function projectPreview(onEdit) {
  var el = h("aside", { class: "pprev", "aria-label": "Project preview" });
  var seq = 0, cur = null, frameBox = null;
  function emptyState(text, sub) {
    clear(el); el.classList.add("idle");
    el.appendChild(h("div", { class: "pvidle" }, h("div", { class: "pvico", "aria-hidden": "true" }, h("i"), h("i"), h("i")), h("b", { text: text }), h("p", { class: "hint", text: sub || "" })));
  }
  function head(p) {
    return h("div", { class: "pvhead" },
      h("div", { class: "pvt" }, h("h2", { text: p.title }), h("small", { text: [p.category, fmtDate(p.date), p.client ? "Client: " + p.client : ""].filter(Boolean).join("  ·  ") }), h("div", { class: "pflags" }, flagChips(p))),
      h("div", { class: "pvbtns" },
        h("a", { class: "btn primary", href: "#/projects/" + p.id, text: "Edit project" }),
        p.galleryUrl ? h("button", { class: "btn", type: "button", onclick: function () { openNewTab(p.galleryUrl); } }, "Open gallery", aic("ext", 16)) : null));
  }
  function galleryPane(p) {
    if (!p.galleryUrl) {
      return h("div", { class: "pvnone" }, h("b", { text: "No gallery link yet" }),
        h("p", { class: "hint", text: "Paste the client's “Link to the full gallery” in the project and the real gallery website shows here." }),
        h("a", { class: "btn", href: "#/projects/" + p.id, text: "Add the link" }));
    }
    var stage = h("div", { class: "pvstage" });
    var frame = h("div", { class: "pvframe" }); frameBox = frame;
    // Google Sites never allows itself to be shown inside another page, so those start on the snapshot view (a picture Google takes of the site)
    var mode = /^https:\/\/sites\.google\.com\//i.test(p.galleryUrl) ? "snap" : "live";
    var snap = h("div", { class: "pvsnap" });
    var width = function () { frame.style.width = PL.dev === "phone" ? "390px" : (PL.dev === "tablet" ? "768px" : "100%"); };
    function load() {
      clear(frame);
      frame.appendChild(h("iframe", { src: "/pv#" + encodeURIComponent(p.galleryUrl), title: "Preview of " + p.title, referrerpolicy: "no-referrer" }));
    }
    var snapKey = function () { return p.id + ":" + (PL.dev === "phone" ? "m" : "d"); };
    function showSnapError(msg) {
      clear(snap);
      snap.appendChild(h("div", { class: "pvnone" }, h("b", { text: "No snapshot" }), h("p", { class: "hint", text: msg }),
        h("div", { class: "row" }, S.config.snapshot ? h("button", { class: "btn", type: "button", text: "Try again", onclick: take }) : null, h("button", { class: "btn", type: "button", onclick: function () { openNewTab(p.galleryUrl); } }, "Open gallery", aic("ext", 16)))));
    }
    function paintSnap() {
      clear(snap);
      var c = PL.shots[snapKey()];
      if (c) {
        snap.appendChild(h("div", { class: "snapimg" + (c.strategy === "mobile" ? " ph" : "") }, h("img", { src: c.shot, alt: "Snapshot of " + p.title })));
        snap.appendChild(h("div", { class: "row snaprow" }, h("small", { class: "hint", text: "Picture taken " + ago(c.takenAt) + " (" + (c.strategy === "mobile" ? "phone" : "desktop") + " view). It is a screenshot, not the live site." }), h("span", { class: "grow" }), h("button", { class: "btn sm", type: "button", text: "Take a new one", onclick: take })));
      } else if (!S.config.snapshot) {
        snap.appendChild(h("div", { class: "pvnone" }, h("b", { text: "Snapshots are not turned on yet" }),
          h("p", { class: "hint", text: "Google Sites cannot be shown live inside this page. With a free Google key the admin can show a picture of the site instead. The steps are in README-SETUP, part 10 (about 5 minutes, once)." }),
          h("button", { class: "btn", type: "button", onclick: function () { openNewTab(p.galleryUrl); } }, "Open gallery", aic("ext", 16))));
      } else {
        snap.appendChild(h("div", { class: "pvnone" }, h("b", { text: "Show this site as a picture" }),
          h("p", { class: "hint", text: "This website cannot be shown live inside another page. Press the button and Google opens it for us and sends back a screenshot. It takes about 20 to 40 seconds." }),
          h("button", { class: "btn primary", type: "button", text: "Take a snapshot", onclick: take })));
      }
    }
    function take() {
      var key = snapKey(), strategy = PL.dev === "phone" ? "mobile" : "desktop";
      clear(snap);
      snap.appendChild(h("div", { class: "pvidle" }, h("div", { class: "pvico", "aria-hidden": "true" }, h("i"), h("i"), h("i")), h("b", { text: "Google is opening the website…" }), h("p", { class: "hint", text: "This takes 20 to 40 seconds. You can keep working; it will be here when it is ready." })));
      api("projects.shot", { id: p.id, strategy: strategy }).then(function (j) {
        if (j.ok) {
          var keys = Object.keys(PL.shots); if (keys.length >= 10) delete PL.shots[keys[0]];   // kept in this page's memory only, never saved anywhere
          PL.shots[key] = { shot: j.shot, takenAt: j.takenAt, strategy: j.strategy };
        }
        if (!snap.isConnected || key !== snapKey()) return;   // they moved to another project meanwhile: the picture is kept for when they come back
        if (j.ok) paintSnap(); else showSnapError(j.message || "Could not take the snapshot.");
      });
    }
    var seg = h("div", { class: "seg", role: "group", "aria-label": "Preview width" });
    [["desktop", "Desktop"], ["tablet", "Tablet"], ["phone", "Phone"]].forEach(function (d) {
      var b = h("button", { class: "sg" + (PL.dev === d[0] ? " on" : ""), type: "button", "aria-pressed": PL.dev === d[0] ? "true" : "false", text: d[1], onclick: function () {
        PL.dev = d[0]; [].forEach.call(seg.children, function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); }); width();
        if (mode === "snap") paintSnap();
      } });
      seg.appendChild(b);
    });
    var modeSeg = h("div", { class: "seg", role: "group", "aria-label": "Preview type" });
    var reloadBtn = h("button", { class: "btn ghost", type: "button", text: "Reload", onclick: load });
    var hint = h("small", { class: "hint" });
    function setMode(m, first) {
      mode = m;
      [].forEach.call(modeSeg.children, function (x) { var on = x.getAttribute("data-m") === m; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on ? "true" : "false"); });
      clear(stage);
      if (m === "live") { stage.appendChild(frame); if (!frame.firstChild) load(); }
      else { stage.appendChild(snap); paintSnap(); }
      reloadBtn.hidden = m !== "live";
      hint.textContent = m === "live" ? "This is the real gallery website. If it stays blank or says “refused to connect”, that site does not allow being shown inside another page (Google Sites never does). Switch to Snapshot, or use Open gallery." : "A picture of the site taken by Google, so it can be old. Use “Take a new one” after the site changes.";
    }
    [["live", "Live"], ["snap", "Snapshot"]].forEach(function (m) { modeSeg.appendChild(h("button", { class: "sg", type: "button", "data-m": m[0], "aria-pressed": "false", text: m[1], onclick: function () { setMode(m[0]); } })); });
    width();
    setMode(mode, true);
    return h("div", { class: "pvgal" },
      h("div", { class: "pvbar" }, modeSeg, seg, reloadBtn, h("span", { class: "grow" }), h("small", { class: "pvurl", text: p.galleryUrl.replace(/^https:\/\//, "") })),
      stage, hint);
  }
  function detailsPane(p, token) {
    var box = h("div", { class: "pvdet" }, h("p", { class: "sub", text: "Loading…" }));
    var done = function (f) {
      if (token !== seq) return;
      clear(box);
      var photos = f.photos || [];
      var cropOf = {}; (f.crops || []).forEach(function (c) { cropOf[c.id] = c; });
      box.appendChild(h("div", { class: "pvcover" }, photos[0] && photos[0].tok ? coverImg(photos[0].tok, 900, cropOf[photos[0].id], "", function (e) { e.target.classList.add("bad"); }) : h("span", { class: "noimg", text: "No photos yet" })));
      box.appendChild(h("dl", { class: "pvmeta" },
        h("dt", { text: "Photos" }), h("dd", { text: String(photos.length) }),
        h("dt", { text: "Films" }), h("dd", { text: String((f.videos || []).length) }),
        h("dt", { text: "Included" }), h("dd", { text: (f.tags || []).join(", ") || "Not set" }),
        h("dt", { text: "Last change" }), h("dd", { text: (f.updatedBy ? f.updatedBy + ", " : "") + ago(f.updatedAt) }),
        h("dt", { text: "Address" }), h("dd", { class: "mono", text: "/catalog/" + f.slug })));
      if (f.blurb) box.appendChild(h("p", { class: "pvblurb", text: f.blurb }));
      if (photos.length > 1) {
        var strip = h("div", { class: "pvstrip" });
        photos.slice(0, 24).forEach(function (x, i) { strip.appendChild(h("span", { class: "pvph" }, x.tok ? coverImg(x.tok, cropOf[x.id] ? 400 : 200, cropOf[x.id], "Photo " + (i + 1), function (e) { e.target.classList.add("bad"); }) : null)); });
        box.appendChild(h("h3", { text: "Photos" })); box.appendChild(strip);
        if (photos.length > 24) box.appendChild(h("small", { class: "hint", text: "+ " + (photos.length - 24) + " more in the editor." }));
      }
      if ((f.videos || []).length) {
        box.appendChild(h("h3", { text: "Films" }));
        f.videos.forEach(function (v, i) {
          box.appendChild(h("div", { class: "pvfilm" },
            h("span", { class: "fmini" }, h("img", { src: previewSrc(v.thumbTok || v.tok, 200), alt: "", loading: "lazy", onerror: function (e) { e.target.classList.add("bad"); } })),
            h("span", { class: "pmain" }, h("b", { text: v.title || (p.title + " film " + (i + 1)) }), h("small", { text: v.feature === false ? "Not on Featured films" : "On Featured films" }))));
        });
      }
    };
    if (PL.full[p.id]) done(PL.full[p.id]);
    else api("projects.get", { id: p.id }).then(function (j) {
      if (token !== seq) return;
      if (!j.ok) { clear(box); box.appendChild(h("p", { class: "err", text: j.message || "Could not load this project." })); return; }
      PL.full[p.id] = j.project; done(j.project);
    });
    return box;
  }
  function show(p) {
    cur = p; var token = ++seq;
    clear(el); el.classList.remove("idle"); frameBox = null;
    var body = h("div", { class: "pvbody" });
    var tabs = h("div", { class: "seg pvtabs", role: "tablist" });
    function paintTab() {
      [].forEach.call(tabs.children, function (b) { var on = b.getAttribute("data-t") === PL.tab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
      clear(body); frameBox = null;
      body.appendChild(PL.tab === "details" ? detailsPane(p, token) : galleryPane(p));
    }
    [["site", "Gallery site"], ["details", "Details"]].forEach(function (t) {
      tabs.appendChild(h("button", { class: "sg", type: "button", role: "tab", "data-t": t[0], text: t[1], onclick: function () { PL.tab = t[0]; paintTab(); } }));
    });
    el.appendChild(head(p)); el.appendChild(tabs); el.appendChild(body);
    paintTab();
  }
  // refresh just the top part (after a status or highlight change) without reloading the frame
  function refresh(p) {
    if (!cur || cur.id !== p.id) return;
    var old = el.querySelector(".pvhead");
    if (old) { cur = p; el.replaceChild(head(p), old); }
  }
  function none(text, sub) { cur = null; seq++; frameBox = null; emptyState(text, sub); }
  none("Select a project to preview it", "Click a project in the list. Its real gallery website shows here. Nothing opens until you press Edit project.");
  return { el: el, show: show, refresh: refresh, none: none, current: function () { return cur; } };
}

function viewProjectList(host) {
  var search = h("input", { type: "search", placeholder: "Search title, client or category", "aria-label": "Search projects", value: PL.q });
  var tabs = h("div", { class: "tabs", role: "tablist" });
  var list = h("div", { class: "plist", role: "list" });
  var wide = function () { return window.matchMedia("(min-width: 1100px)").matches; };
  var pv = projectPreview();
  var owner = S.user.role === "owner";

  function find(id) { for (var i = 0; i < PL.items.length; i++) if (PL.items[i].id === id) return PL.items[i]; return null; }
  function select(p) {
    PL.sel = p.id;
    [].forEach.call(list.children, function (r) { var on = r.getAttribute("data-id") === p.id; r.classList.toggle("sel", on); r.setAttribute("aria-current", on ? "true" : "false"); });
    pv.show(p);
  }
  function merge(np) {
    for (var i = 0; i < PL.items.length; i++) if (PL.items[i].id === np.id) PL.items[i] = np;
    paint(); if (PL.sel === np.id) pv.refresh(np);
  }
  function reload() {
    return api("projects.list").then(function (j) {
      if (!j.ok) return;
      PL.items = j.projects; PL.recentNow = j.recentNow || []; PL.cats = j.categories; PL.tags = j.tags; PL.loaded = true; PL.full = {};
      var cur = find(PL.sel); if (PL.sel && !cur) { PL.sel = ""; pv.none("Select a project to preview it", "Click a project in the list."); }
      paint(); if (cur && pv.current() && pv.current().id === cur.id) pv.refresh(cur);
    });
  }
  function change(p, call, msg) {
    call.then(function (j) {
      if (!j.ok) { toast(j.message || "Could not change the project.", "bad"); return; }
      toast(msg, "ok"); refreshPublish(); if (j.project) merge(j.project); reload();
    });
  }
  function setStatus(p, status, msg) { change(p, api("projects.setStatus", { id: p.id, status: status }), msg); }
  function menuFor(p) {
    var items = [{ label: "Edit project", run: function () { location.hash = "#/projects/" + p.id; } }];
    if (p.galleryUrl) items.push({ label: "Open gallery site", ext: true, run: function () { openNewTab(p.galleryUrl); } });
    items.push("-");
    items.push({ label: p.highlight ? "Remove highlight" : "Make a highlight", run: function () { change(p, api("projects.setHighlight", { id: p.id, highlight: !p.highlight }), p.highlight ? "Highlight removed" : "Marked as a highlight"); } });
    if (p.status !== "published" && p.status !== "archived") items.push({ label: "Mark as published", run: function () { setStatus(p, "published", "Marked as published. Press Publish to put it on the website."); } });
    if (p.status === "published") items.push({ label: "Move back to drafts", run: function () { setStatus(p, "draft", "Moved to drafts"); } });
    if (p.status !== "archived") items.push({ label: "Archive", run: function () {
      confirmBox({ title: "Archive “" + p.title + "”?", body: "It disappears from the website after the next publish. You can bring it back anytime.", ok: "Archive" }).then(function (y) { if (y) setStatus(p, "archived", "Archived"); });
    } });
    else items.push({ label: "Restore to drafts", run: function () { setStatus(p, "draft", "Restored to drafts"); } });
    if (owner) {
      items.push("-");
      items.push({ label: "Delete forever…", danger: true, run: function () {
        confirmBox({ title: "Delete “" + p.title + "”?", body: "This cannot be undone. Archive is safer if you are not sure.", ok: "Delete forever", danger: true }).then(function (y) {
          if (!y) return;
          api("projects.delete", { id: p.id }).then(function (j) {
            if (!j.ok) { toast(j.message || "Could not delete.", "bad"); return; }
            toast("Deleted", "ok"); refreshPublish();
            PL.items = PL.items.filter(function (x) { return x.id !== p.id; });
            if (PL.sel === p.id) { PL.sel = ""; pv.none("Select a project to preview it", "Click a project in the list."); }
            paint(); reload();
          });
        });
      } });
    }
    return items;
  }

  function paint() {
    clear(tabs);
    [["all", "All"], ["published", "Published"], ["draft", "Drafts"], ["archived", "Archived"]].forEach(function (t) {
      var n = PL.items.filter(function (p) { return t[0] === "all" || p.status === t[0]; }).length;
      tabs.appendChild(h("button", { class: "tab" + (PL.status === t[0] ? " on" : ""), type: "button", role: "tab", "aria-selected": PL.status === t[0] ? "true" : "false", text: t[1] + " " + n, onclick: function () { PL.status = t[0]; paint(); } }));
    });
    var q = PL.q.trim().toLowerCase();
    var rows = PL.items.filter(function (p) {
      return (PL.status === "all" || p.status === PL.status) && (!q || (p.title + " " + p.client + " " + p.category).toLowerCase().indexOf(q) >= 0);
    });
    clear(list);
    if (!rows.length) {
      list.appendChild(h("div", { class: "empty" }, h("p", { text: PL.items.length ? "No projects match." : "No projects yet." }),
        PL.items.length ? null : h("a", { class: "btn primary", href: "#/projects/new", text: "Add the first project" })));
      return;
    }
    rows.forEach(function (p) {
      var more = h("button", { class: "pmore", type: "button", "aria-haspopup": "menu", "aria-expanded": "false", "aria-label": "Options for " + p.title, title: "Options", text: "⋯",
        onclick: function (e) { e.stopPropagation(); openMenu(more, menuFor(p)); } });
      var row = h("div", { class: "prow" + (PL.sel === p.id ? " sel" : ""), role: "listitem", tabindex: "0", "data-id": p.id, "aria-current": PL.sel === p.id ? "true" : "false" },
        h("span", { class: "pthumb" }, p.thumb ? coverImg(p.thumb, p.thumbCrop ? 400 : 200, p.thumbCrop, "", function (e) { e.target.classList.add("bad"); }) : h("span", { class: "noimg", text: "No photo" })),
        h("span", { class: "pmain" },
          h("b", { text: p.title }),
          h("small", { text: [p.category, fmtDate(p.date), p.photoCount + " photo" + (p.photoCount === 1 ? "" : "s")].filter(Boolean).join("  ·  ") }),
          h("span", { class: "pflags" }, flagChips(p))),
        more);
      row.addEventListener("click", function (e) {
        if (e.target.closest && e.target.closest(".pmore")) return;
        if (wide()) select(p); else location.hash = "#/projects/" + p.id; // on a narrow screen there is no room for the preview, so it opens the editor
      });
      row.addEventListener("keydown", function (e) {
        if (e.target !== row) return;
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); row.click(); }
        else if (e.key === "ArrowDown" && row.nextElementSibling) { e.preventDefault(); row.nextElementSibling.focus(); }
        else if (e.key === "ArrowUp" && row.previousElementSibling) { e.preventDefault(); row.previousElementSibling.focus(); }
        else if (e.key === "F10" && e.shiftKey || e.key === "ContextMenu") { e.preventDefault(); more.click(); }
      });
      list.appendChild(row);
    });
  }
  search.addEventListener("input", function () { PL.q = search.value; paint(); });
  host.appendChild(h("div", { class: "head" },
    h("div", {}, h("h1", { text: "Projects" }), h("p", { class: "sub", text: "Click a project to preview its gallery. Use ⋯ for more options, or Edit project to change it." })),
    h("a", { class: "btn primary", href: "#/projects/new" }, aic("plus", 16), "New project")));
  host.appendChild(h("div", { class: "pshell" },
    h("div", { class: "pleft" }, h("div", { class: "toolbar" }, search, tabs), list, h("p", { class: "hint", text: "On the Recent bar means it is on the website's “Recently delivered” bar after the next publish." })),
    pv.el));
  if (PL.loaded) { var keep = find(PL.sel); paint(); if (keep && wide()) pv.show(keep); }
  api("projects.list").then(function (j) {
    if (!j.ok) { clear(list); list.appendChild(h("p", { class: "err", text: j.message || "Could not load projects." })); return; }
    PL.items = j.projects; PL.recentNow = j.recentNow || []; PL.cats = j.categories; PL.tags = j.tags; PL.loaded = true; PL.full = {};
    var cur = find(PL.sel); if (!cur) PL.sel = "";
    paint();
    // on a big monitor the right half would be an empty box: open the first project there so the space is used (nothing is loaded from Google, a Google Sites project waits for "Take a snapshot")
    if (!cur && window.innerWidth >= 1500 && PL.items.length && !PL.autoDone) { PL.autoDone = true; var first = PL.items[0]; select(first); return; }
    if (cur && wide()) { if (!pv.current() || pv.current().id !== cur.id) pv.show(cur); else pv.refresh(cur); }
  });
}

/* ---------------------------------------------------------------- the project form */
function viewProjectForm(host, id) {
  var isNew = !id;
  var F = { photos: [], base: "", status: "draft", recent: "auto", onPhotos: [], initialVideos: [] };
  host.appendChild(h("p", { class: "sub", text: "Loading…" }));
  var load = isNew ? Promise.resolve(null) : api("projects.get", { id: id });
  var cats = PL.loaded ? Promise.resolve() : api("projects.list").then(function (j) { if (j.ok) { PL.items = j.projects; PL.recentNow = j.recentNow || []; PL.cats = j.categories; PL.tags = j.tags; PL.loaded = true; } });
  Promise.all([load, cats]).then(function (r) {
    clear(host);
    if (r[0] && !r[0].ok) { host.appendChild(h("div", { class: "empty" }, h("p", { text: r[0].message || "Could not open this project." }), h("a", { class: "btn", href: "#/projects", text: "Back to projects" }))); return; }
    var p = r[0] ? r[0].project : null;
    buildForm(host, p);
  });

  function buildForm(host, p) {
    S.dirty = false;
    var dirty = function () { S.dirty = true; saveBar.classList.add("dirty"); };
    var on = function (el) { el.addEventListener("input", dirty); el.addEventListener("change", dirty); return el; };

    var title = on(h("input", { type: "text", maxlength: "120", value: p ? p.title : "", placeholder: "e.g. Maria & Jose's Wedding" }));
    var category = on(h("input", { type: "text", maxlength: "40", list: "catlist", value: p ? p.category : "", placeholder: "e.g. Wedding, Debut, Christening" }));
    var catlist = h("datalist", { id: "catlist" }, PL.cats.map(function (c) { return h("option", { value: c }); }));
    var date = on(h("input", { type: "date", value: p ? p.date : todayISO() }));
    var client = on(h("input", { type: "text", maxlength: "120", value: p ? p.client : "", placeholder: "Client name (only the team sees this)" }));
    var tags = on(h("input", { type: "text", value: p ? p.tags.join(", ") : "", list: "taglist", placeholder: "Photo, Film, Drone" }));
    var taglist = h("datalist", { id: "taglist" }, PL.tags.map(function (t) { return h("option", { value: t }); }));
    var blurb = on(h("textarea", { rows: "3", maxlength: "600", placeholder: "Optional. A short story shown on the album page. Leave empty to hide that part." }, p ? p.blurb : ""));
    blurb.value = p ? p.blurb : "";
    var gallery = on(h("input", { type: "text", maxlength: "500", value: p ? p.galleryUrl : "", placeholder: "https://sites.google.com/view/…  (the client's full gallery)" }));

    F.photos = p ? p.photos.map(function (x) { return { id: x.id, tok: x.tok }; }) : [];
    F.crops = {}; (p && p.crops ? p.crops : []).forEach(function (c) { F.crops[c.id] = { x: c.x, y: c.y, w: c.w, h: c.h }; });
    F.base = p ? p.updatedAt : "";
    F.initialVideos = p ? (p.videos || []) : [];
    var photoBox = photosEditor(F, dirty);
    var filmBox = filmsEditor(F, dirty, function () { return title.value.trim(); });
    title.addEventListener("input", function () { filmBox.refreshNames(); });

    var status = on(h("select", { value: p ? p.status : "draft" },
      h("option", { value: "draft", text: "Draft: only the team sees it" }),
      h("option", { value: "published", text: "Published: shows on the website" }),
      h("option", { value: "archived", text: "Archived: hidden, but kept" })));
    status.value = p ? p.status : "draft";
    var recent = p ? p.recent : "auto";
    var recentRadios = [
      ["auto", "Automatic (recommended)", function () { return "Shows on the Recent bar while it was delivered within the last " + S.settings.recentDays + " days (max " + S.settings.recentMax + " items). It drops off by itself."; }],
      ["always", "Always show on Recent", function () { return "Keeps it on the Recent bar even when it is older. Use for something you want to show off."; }],
      ["never", "Never show on Recent", function () { return "Stays in the Catalog but never on the Recent bar."; }],
    ].map(function (r) {
      var inp = h("input", { type: "radio", name: "recent", value: r[0], checked: recent === r[0] });
      inp.addEventListener("change", function () { if (inp.checked) { recent = r[0]; dirty(); } });
      return h("label", { class: "radio" }, inp, h("span", {}, h("b", { text: r[1] }), h("small", { text: r[2]() })));
    });
    var highlight = on(h("input", { type: "checkbox", checked: p ? p.highlight : false }));
    var badge = on(h("input", { type: "text", maxlength: "24", value: p ? p.badge : "", placeholder: "Optional. Default is “New album” (or “Highlights”)" }));

    var err = h("p", { class: "err", role: "alert" });
    var form = h("form", { class: "pform cols", novalidate: true });

    function collect(statusOverride) {
      return {
        title: title.value, category: category.value, date: date.value, client: client.value, tags: tags.value, blurb: blurb.value, galleryUrl: gallery.value,
        photos: F.photos.map(function (x) { return x.id; }), crops: F.photos.filter(function (x) { return F.crops[x.id]; }).map(function (x) { var c = F.crops[x.id]; return { id: x.id, x: c.x, y: c.y, w: c.w, h: c.h }; }), cover: "", videos: filmBox.collect(), recent: recent, highlight: highlight.checked, badge: badge.value, status: statusOverride || status.value,
      };
    }
    function save(statusOverride, publishAfter, btn) {
      err.textContent = ""; showFieldErrors(form, {});
      busy(btn, true, "Saving…");
      return api("projects.save", { id: p ? p.id : undefined, base: p ? F.base : undefined, project: collect(statusOverride) }).then(function (j) {
        if (!j.ok) {
          busy(btn, false);
          if (j.fields) { showFieldErrors(form, j.fields); err.textContent = "Please fix the marked fields."; }
          else err.textContent = j.message || "Could not save.";
          return;
        }
        S.dirty = false; PL.loaded = false;
        toast("Saved", "ok");
        var done = function () { busy(btn, false); refreshPublish(); if (!p) location.hash = "#/projects/" + j.project.id; else route(); };
        if (publishAfter) api("publish").then(function (pj) { if (pj.ok) { S.publish = pj.publish; toast("Publishing started. It will be live in about a minute.", "ok"); } else toast(pj.message || "Saved, but could not start publishing.", "warn"); done(); });
        else done();
      });
    }

    var saveBtn = h("button", { class: "btn", type: "button", text: "Save", onclick: function () { save(null, false, saveBtn); } });
    var pubBtn = h("button", { class: "btn primary", type: "button", text: "Save & publish to site", onclick: function () { save("published", true, pubBtn); }, disabled: !S.config.publish, title: S.config.publish ? "" : "Publishing is not connected yet (see README-SETUP)" });
    var saveBar = h("div", { class: "savebar" },
      h("a", { class: "btn ghost", href: "#/projects", text: "Back" }),
      h("span", { class: "grow" }), err, saveBtn, pubBtn);

    var side = [];
    if (p) {
      var actions = h("div", { class: "row wrap" },
        p.status !== "archived" ? h("button", { class: "btn", type: "button", text: "Archive", onclick: function () {
          confirmBox({ title: "Archive this project?", body: "It disappears from the website after the next publish. You can bring it back anytime.", ok: "Archive" }).then(function (y) {
            if (y) api("projects.setStatus", { id: p.id, status: "archived" }).then(function (j) { if (j.ok) { S.dirty = false; PL.loaded = false; toast("Archived", "ok"); refreshPublish(); route(); } else toast(j.message, "bad"); });
          });
        } }) : h("button", { class: "btn", type: "button", text: "Restore as draft", onclick: function () {
          api("projects.setStatus", { id: p.id, status: "draft" }).then(function (j) { if (j.ok) { S.dirty = false; PL.loaded = false; toast("Restored as draft", "ok"); refreshPublish(); route(); } else toast(j.message, "bad"); });
        } }),
        S.user.role === "owner" ? h("button", { class: "btn danger", type: "button", text: "Delete forever", onclick: function () {
          confirmBox({ title: "Delete “" + p.title + "”?", body: "This cannot be undone. Archive is safer if you are not sure.", ok: "Delete forever", danger: true }).then(function (y) {
            if (y) api("projects.delete", { id: p.id }).then(function (j) { if (j.ok) { S.dirty = false; PL.loaded = false; toast("Deleted", "ok"); refreshPublish(); location.hash = "#/projects"; } else toast(j.message, "bad"); });
          });
        } }) : null);
      side.push(h("section", { class: "card" }, h("h3", { text: "This project" }), h("p", { class: "hint", text: "Address on the site: " + p.slug + ". Added by " + (p.createdBy || "?") + ", " + ago(p.createdAt) + "." }), actions));
    }

    form.appendChild(h("section", { class: "card" }, h("h2", { text: "Basics" }),
      field("Title", title, "Shown as the album name.", "title"),
      h("div", { class: "grid2" }, field("Category", category, "Pick one that exists or type a new one. Each category becomes a filter on the Catalog.", "category"), field("Date delivered", date, "", "date")),
      field("Client", client, "For the team only. It is never shown on the website.", "client"), catlist));
    form.appendChild(h("section", { class: "card" }, h("h2", { text: "Details" }),
      field("What was included", tags, "Separate with commas, up to 8. Example: Photo, Film.", "tags"), taglist,
      field("Short story", blurb, "", "blurb"),
      field("Link to the full gallery", gallery, "The “Open full gallery” button. Leave empty to show “coming soon”.", "galleryUrl")));
    form.appendChild(h("section", { class: "card full" }, h("h2", { text: "Photos" }), photoBox, h("div", { class: "field", "data-field": "photos" }, h("small", { class: "ferr", role: "alert" })), h("div", { class: "field", "data-field": "cover" }, h("small", { class: "ferr", role: "alert" }))));
    form.appendChild(h("section", { class: "card full" }, h("h2", { text: "Films" }), filmBox.el));
    form.appendChild(h("section", { class: "card" }, h("h2", { text: "Where it shows" }),
      field("Status", status, "Only Published projects reach the website. Changes go live when you press Publish.", "status"),
      h("div", { class: "field", "data-field": "recent" }, h("span", { class: "lbl", text: "Recently delivered bar" }), h("div", { class: "radios" }, recentRadios), h("small", { class: "ferr", role: "alert" })),
      h("label", { class: "check" }, highlight, h("span", {}, h("b", { text: "Highlight" }), h("small", { text: "Pins it to the top of the Catalog page and gives it a “Highlights” tag." }))),
      field("Tag text (optional)", badge, "The small label on the Recent bar.", "badge")));

    host.appendChild(h("div", { class: "head" }, h("div", {}, h("h1", { text: p ? "Edit project" : "New project" }), h("p", { class: "sub", text: p ? p.title : "Fill the form, add photos, then save." }))));
    host.appendChild(h("div", { class: "split" }, h("div", { class: "main" }, form), h("aside", { class: "side" }, previewCard(title, category, date, F), side)));
    host.appendChild(saveBar);
    title.focus();
  }
}

/* small live preview of the album card */
function previewCard(title, category, date, F) {
  var noimg = h("span", { class: "noimg", text: "No photo yet" }), ph = h("div", { class: "pv-ph" }, noimg), shown = "";
  var t = h("b", { class: "pv-t" }), s = h("small", { class: "pv-s" });
  var wrap = h("div", { class: "pv" }, ph, h("div", { class: "pv-b" }, t, s));
  function paint() {
    t.textContent = title.value || "Untitled project";
    s.textContent = [category.value, fmtDate(date.value)].filter(Boolean).join("  ·  ");
    var f = F.photos[0], c = f && F.crops && F.crops[f.id], key = f && f.tok ? f.id + JSON.stringify(c || "") : "";
    noimg.hidden = !!(f && f.tok);
    if (key !== shown) { // only rebuild the picture when the first photo or its crop changed
      shown = key; [].slice.call(ph.querySelectorAll("img")).forEach(function (x) { ph.removeChild(x); });
      if (f && f.tok) { var im = coverImg(f.tok, c ? 960 : 480, c, ""); im.classList.add("pv-img"); ph.appendChild(im); }
    }
  }
  [title, category, date].forEach(function (i) { i.addEventListener("input", paint); });
  (F.onPhotos = F.onPhotos || []).push(paint); paint();
  return h("section", { class: "card" }, h("h3", { text: "Preview" }), wrap, h("p", { class: "hint", text: "Roughly how it looks as a card. The first photo is the thumbnail." }));
}
