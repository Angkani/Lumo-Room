/* LUMO ADMIN: project list and project form. */
var PL = { items: [], recentNow: [], cats: [], tags: [], q: "", status: "all", loaded: false };

var STATUS_TXT = { draft: "Draft", published: "Published", archived: "Archived" };
var RECENT_TXT = { auto: "Auto", always: "Always", never: "Never" };

function viewProjectList(host) {
  var search = h("input", { type: "search", placeholder: "Search title, client or category", "aria-label": "Search projects", value: PL.q });
  var tabs = h("div", { class: "tabs", role: "tablist" });
  var list = h("div", { class: "plist" });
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
      var live = PL.recentNow.indexOf(p.slug) >= 0;
      list.appendChild(h("a", { class: "prow", href: "#/projects/" + p.id },
        h("span", { class: "pthumb" }, p.thumb ? h("img", { src: previewSrc(p.thumb, 200), alt: "", loading: "lazy", onerror: function (e) { e.target.classList.add("bad"); } }) : h("span", { class: "noimg", text: "No photo" })),
        h("span", { class: "pmain" }, h("b", { text: p.title }), h("small", { text: [p.category, fmtDate(p.date), p.client ? "Client: " + p.client : ""].filter(Boolean).join("  ·  ") })),
        h("span", { class: "pflags" },
          chip(STATUS_TXT[p.status] || p.status, p.status),
          live ? chip("On Recent bar", "live") : null,
          p.recent !== "auto" ? chip("Recent: " + RECENT_TXT[p.recent], "soft") : null,
          p.highlight ? chip("Highlight", "gold") : null,
          p.videoCount ? chip(p.videoCount + (p.videoCount === 1 ? " film" : " films"), "film") : null),
        h("span", { class: "pmeta", text: p.photoCount + " photo" + (p.photoCount === 1 ? "" : "s") }),
        h("span", { class: "pmeta", text: (p.updatedBy ? p.updatedBy + ", " : "") + ago(p.updatedAt) })));
    });
  }
  search.addEventListener("input", function () { PL.q = search.value; paint(); });
  host.appendChild(h("div", { class: "head" },
    h("div", {}, h("h1", { text: "Projects" }), h("p", { class: "sub", text: "Everything on the Catalog page. Add, edit or hide a project here, then press Publish." })),
    h("a", { class: "btn primary", href: "#/projects/new", text: "+ New project" })));
  host.appendChild(h("div", { class: "toolbar" }, search, tabs));
  host.appendChild(list);
  host.appendChild(h("p", { class: "hint", text: "On the Recent bar means it is on the website's “Recently delivered” bar after the next publish." }));
  if (PL.loaded) paint();
  api("projects.list").then(function (j) {
    if (!j.ok) { clear(list); list.appendChild(h("p", { class: "err", text: j.message || "Could not load projects." })); return; }
    PL.items = j.projects; PL.recentNow = j.recentNow || []; PL.cats = j.categories; PL.tags = j.tags; PL.loaded = true; paint();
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
    var form = h("form", { class: "pform", novalidate: true });

    function collect(statusOverride) {
      return {
        title: title.value, category: category.value, date: date.value, client: client.value, tags: tags.value, blurb: blurb.value, galleryUrl: gallery.value,
        photos: F.photos.map(function (x) { return x.id; }), cover: "", videos: filmBox.collect(), recent: recent, highlight: highlight.checked, badge: badge.value, status: statusOverride || status.value,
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
    form.appendChild(h("section", { class: "card" }, h("h2", { text: "Photos" }), photoBox, h("div", { class: "field", "data-field": "photos" }, h("small", { class: "ferr", role: "alert" })), h("div", { class: "field", "data-field": "cover" }, h("small", { class: "ferr", role: "alert" }))));
    form.appendChild(h("section", { class: "card" }, h("h2", { text: "Films" }), filmBox.el));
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
  var img = h("img", { alt: "", class: "pv-img" }), noimg = h("span", { class: "noimg", text: "No photo yet" });
  var t = h("b", { class: "pv-t" }), s = h("small", { class: "pv-s" });
  var wrap = h("div", { class: "pv" }, h("div", { class: "pv-ph" }, img, noimg), h("div", { class: "pv-b" }, t, s));
  function paint() {
    t.textContent = title.value || "Untitled project";
    s.textContent = [category.value, fmtDate(date.value)].filter(Boolean).join("  ·  ");
    var f = F.photos[0];
    img.hidden = !(f && f.tok); noimg.hidden = !!(f && f.tok);
    if (f && f.tok) img.src = previewSrc(f.tok, 480);
  }
  [title, category, date].forEach(function (i) { i.addEventListener("input", paint); });
  (F.onPhotos = F.onPhotos || []).push(paint); paint();
  return h("section", { class: "card" }, h("h3", { text: "Preview" }), wrap, h("p", { class: "hint", text: "Roughly how it looks as a card. The first photo is the thumbnail." }));
}

/* ---------------------------------------------------------------- photos */
function photosEditor(F, dirty) {
  var grid = h("div", { class: "pgrid" });
  var ta = h("textarea", { rows: "3", placeholder: "Paste Google Drive links or IDs here. Many at once is fine: one per line, or separated by commas or spaces.", "aria-label": "Photo links" });
  var note = h("p", { class: "hint", role: "status" });
  var addBtn = h("button", { class: "btn", type: "button", text: "Add photos" });
  var dragFrom = -1;

  function paint() {
    clear(grid);
    if (!F.photos.length) grid.appendChild(h("div", { class: "pempty", text: "No photos yet. Paste links below." }));
    F.photos.forEach(function (ph, i) {
      var tile = h("div", { class: "ptile" + (i === 0 ? " first" : ""), draggable: "true" });
      var img = ph.tok ? h("img", { src: previewSrc(ph.tok, 320), alt: "Photo " + (i + 1), loading: "lazy", draggable: "false" }) : h("span", { class: "noimg", text: "No preview" });
      if (ph.tok) {
        img.addEventListener("error", function () { tile.classList.add("bad"); tile.setAttribute("title", "This photo will not load. In Google Drive set sharing to “Anyone with the link: Viewer”."); });
      }
      tile.appendChild(img);
      if (i === 0) tile.appendChild(h("span", { class: "tbadge", text: "Thumbnail" }));
      tile.appendChild(h("span", { class: "tnum", text: String(i + 1) }));
      tile.appendChild(h("div", { class: "tbtns" },
        i > 0 ? h("button", { type: "button", title: "Make this the thumbnail", "aria-label": "Make photo " + (i + 1) + " the thumbnail", text: "★", onclick: function () { move(i, 0); } }) : null,
        i > 0 ? h("button", { type: "button", title: "Move earlier", "aria-label": "Move photo " + (i + 1) + " earlier", text: "←", onclick: function () { move(i, i - 1); } }) : null,
        i < F.photos.length - 1 ? h("button", { type: "button", title: "Move later", "aria-label": "Move photo " + (i + 1) + " later", text: "→", onclick: function () { move(i, i + 1); } }) : null,
        h("button", { type: "button", class: "x", title: "Remove", "aria-label": "Remove photo " + (i + 1), text: "✕", onclick: function () { F.photos.splice(i, 1); changed(); } })));
      tile.addEventListener("dragstart", function (e) { dragFrom = i; tile.classList.add("drag"); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", String(i)); } catch (x) {} });
      tile.addEventListener("dragend", function () { tile.classList.remove("drag"); [].forEach.call(grid.children, function (c) { c.classList.remove("over"); }); });
      tile.addEventListener("dragover", function (e) { e.preventDefault(); tile.classList.add("over"); });
      tile.addEventListener("dragleave", function () { tile.classList.remove("over"); });
      tile.addEventListener("drop", function (e) { e.preventDefault(); if (dragFrom >= 0 && dragFrom !== i) move(dragFrom, i); dragFrom = -1; });
      grid.appendChild(tile);
    });
    (F.onPhotos || []).forEach(function (fn) { fn(); });
  }
  function changed() { dirty(); paint(); }
  function move(from, to) { var x = F.photos.splice(from, 1)[0]; F.photos.splice(to, 0, x); changed(); }
  function addFiles(files) {
    var have = {}; F.photos.forEach(function (x) { have[x.id] = 1; });
    var added = 0, dup = 0;
    files.forEach(function (f) { if (have[f.id]) dup++; else { have[f.id] = 1; F.photos.push({ id: f.id, tok: f.tok }); added++; } });
    return [added, dup];
  }

  addBtn.addEventListener("click", function () {
    var text = ta.value.trim();
    if (!text) { note.textContent = "Paste at least one Google Drive link or ID first."; return; }
    busy(addBtn, true, "Reading links…"); note.textContent = "";
    api("photos.resolve", { text: text }).then(function (j) {
      if (!j.ok) { busy(addBtn, false); note.textContent = j.message || "Could not read those links."; return; }
      var r = addFiles(j.files), msgs = [];
      if (r[0]) msgs.push("Added " + r[0] + " photo" + (r[0] === 1 ? "" : "s") + ".");
      if (r[1]) msgs.push(r[1] + " already in the list.");
      if (j.rejected.length) msgs.push("Could not read: " + j.rejected.join(", ") + ".");
      var finish = function () { busy(addBtn, false); ta.value = ""; note.textContent = msgs.join(" ") || "Nothing to add."; if (r[0]) changed(); };
      if (j.folders.length) {
        if (!S.config.drive) { msgs.push("That is a folder link. Open the folder in Drive, select the photos, and copy their links (or ask an owner to switch on folder import)."); return finish(); }
        var chain = Promise.resolve();
        j.folders.forEach(function (fid) {
          chain = chain.then(function () { return api("drive.folder", { folder: fid }).then(function (fr) {
            if (!fr.ok) { msgs.push(fr.message || "Could not read the folder."); return; }
            var rr = addFiles(fr.files); msgs.push("Folder: added " + rr[0] + " photo" + (rr[0] === 1 ? "" : "s") + (fr.files.length >= 120 ? " (the first 120)" : "") + ".");
            r[0] += rr[0];
          }); });
        });
        chain.then(finish);
      } else finish();
    });
  });

  var box = h("div", { class: "photos" },
    h("p", { class: "hint", text: "The first photo is the thumbnail. Drag photos to reorder, or use the ← → buttons. ★ makes a photo the thumbnail." }),
    grid,
    h("div", { class: "addbox" }, h("label", { class: "lbl", text: "Add from Google Drive" }), ta,
      h("div", { class: "row" }, addBtn, note),
      h("small", { class: "hint", text: "Any link style works (share link, open link, or just the ID). The photos must be shared as “Anyone with the link”." + (S.config.drive ? " You can also paste a folder link to add every picture in it." : "") })));
  paint();
  return box;
}
