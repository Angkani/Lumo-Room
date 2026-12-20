/* LUMO ADMIN: films.
   - filmsEditor(): the "Films" card inside the project form (up to 2 films per project).
   - viewFilmList() / viewFilmForm(): films that belong to no project (shown on Featured films only). */

var FILM_TIPS = "Export the film as MP4 (H.264), upload it to Google Drive and share it as “Anyone with the link: Viewer”. 1080p and under about 150 MB plays smoothest. YouTube and Vimeo links are not supported.";

/* ---------------------------------------------------------------- one thumbnail chooser (shared by both screens) */
/* o: { F (for the project photos, or null), thumb: {id,tok}|null, videoTok(), onChange() }  ->  { el, get(), refresh() } */
function thumbChooser(o) {
  var F = o.F || { photos: [] };
  var thumb = o.thumb && o.thumb.id ? { id: o.thumb.id, tok: o.thumb.tok || "" } : null;
  var mode = !thumb ? "auto" : (o.F && F.photos.some(function (p) { return p.id === thumb.id; }) ? "project" : "drive");
  var modes = o.F ? [["auto", "Video frame"], ["project", "Project photo"], ["drive", "Other photo"]] : [["auto", "Video frame"], ["drive", "A photo from Drive"]];
  var seg = h("div", { class: "seg", role: "group", "aria-label": "Thumbnail" });
  var pane = h("div", { class: "tpane" });
  var img = h("img", { alt: "", draggable: "false" });
  var none = h("span", { class: "noimg", text: "Add the film first" });
  var result = h("div", { class: "fthumb" }, img, none);
  var drivePhoto = drivePick({ label: "Thumbnail photo", kind: "image", value: mode === "drive" ? thumb : null, placeholder: "Paste the Google Drive link of a photo", onChange: function (c, typing) { if (!typing) { thumb = c; show(); } o.onChange(); } });
  var choose = o.F ? photoChoice(F, thumb && mode === "project" ? thumb.id : "", function (ph) { thumb = { id: ph.id, tok: ph.tok }; show(); o.onChange(); }) : null;
  if (o.F) (F.onPhotos = F.onPhotos || []).push(function () { choose.paint(thumb && mode === "project" ? thumb.id : ""); });

  function show() {
    var tok = thumb && thumb.tok ? thumb.tok : (o.videoTok ? o.videoTok() : "");
    img.hidden = !tok; none.hidden = !!tok;
    if (tok) img.src = previewSrc(tok, 480); else img.removeAttribute("src");
  }
  function paint() {
    clear(seg);
    modes.forEach(function (m) {
      seg.appendChild(h("button", { type: "button", class: "sg" + (mode === m[0] ? " on" : ""), "aria-pressed": mode === m[0] ? "true" : "false", text: m[1], onclick: function () {
        if (mode === m[0]) return;
        mode = m[0];
        if (mode === "auto") thumb = null;
        else if (mode === "project") { if (!(thumb && F.photos.some(function (p) { return p.id === thumb.id; }))) thumb = null; choose.paint(thumb ? thumb.id : ""); }
        else { thumb = drivePhoto.cur(); }
        paint(); show(); o.onChange();
      } }));
    });
    clear(pane);
    if (mode === "auto") pane.appendChild(h("small", { class: "hint", text: "Uses the frame Google Drive makes from the film. If it does not load, the website falls back to the project's first photo." }));
    else if (mode === "project") { pane.appendChild(choose.el); pane.appendChild(h("small", { class: "hint", text: thumb ? "Picked. Click another photo to change it." : "Click the photo to use as the thumbnail." })); }
    else pane.appendChild(drivePhoto.el);
  }
  paint(); show();
  return {
    el: h("div", { class: "tchoose" }, h("div", { class: "tleft" }, seg, pane), h("div", { class: "tright" }, result, h("small", { class: "hint", text: "How the thumbnail will look" }))),
    get: function () { return mode === "auto" ? "" : mode === "drive" ? drivePhoto.get() : (thumb ? thumb.id : ""); },
    refresh: show,
  };
}

/* ---------------------------------------------------------------- the Films card of the project form */
function filmsEditor(F, dirty, titleOf) {
  var items = [];
  var list = h("div", { class: "flist" });
  var addBtn = h("button", { class: "btn", type: "button", text: "+ Add a film", onclick: function () { if (items.length < 2) { items.push(makeItem({})); paint(); dirty(); var last = items[items.length - 1]; last.video.input.focus(); } } });
  var err = h("div", { class: "field", "data-field": "videos" }, h("small", { class: "ferr", role: "alert" }));

  function makeItem(v) {
    var it = { feature: v.feature !== false };
    it.video = drivePick({ label: "Film link", kind: "video", value: v.id ? { id: v.id, tok: v.tok } : null, placeholder: "Paste the Google Drive link of the film",
      onChange: function (c, typing) { dirty(); if (!typing) it.thumb.refresh(); } });
    it.title = h("input", { type: "text", maxlength: "80", value: v.title || "", "aria-label": "Film name" });
    it.title.addEventListener("input", dirty);
    it.thumb = thumbChooser({ F: F, thumb: v.thumb ? { id: v.thumb, tok: v.thumbTok } : null, videoTok: function () { var c = it.video.cur(); return c ? c.tok : ""; }, onChange: dirty });
    it.fe = h("input", { type: "checkbox", checked: it.feature });
    it.fe.addEventListener("change", function () { it.feature = it.fe.checked; dirty(); });
    it.head = h("b", { class: "fh" });
    it.up = h("button", { class: "btn sm", type: "button", text: "Make this the first film", onclick: function () { var i = items.indexOf(it); if (i > 0) { items.splice(i, 1); items.splice(i - 1, 0, it); paint(); dirty(); } } });
    it.rm = h("button", { class: "btn sm danger", type: "button", text: "Remove film", onclick: function () {
      confirmBox({ title: "Remove this film from the project?", body: "The file stays in Google Drive. It just stops showing on the website after you save and publish.", ok: "Remove", danger: true }).then(function (y) {
        if (y) { items.splice(items.indexOf(it), 1); paint(); dirty(); }
      });
    } });
    it.el = h("div", { class: "fitem" },
      h("div", { class: "fhead" }, it.head, h("span", { class: "grow" }), it.up, it.rm),
      h("div", { class: "field" }, h("span", { class: "lbl", text: "Film (from Google Drive)" }), it.video.el),
      h("div", { class: "field" }, h("label", {}, h("span", { class: "lbl", text: "Name (optional)" }), it.title), h("small", { class: "hint", text: "Shown on the player. Leave empty to use the project's name." })),
      h("div", { class: "field" }, h("span", { class: "lbl", text: "Thumbnail" }), it.thumb.el),
      h("label", { class: "check" }, it.fe, h("span", {}, h("b", { text: "Show on Featured films" }), h("small", { text: "On by default. Untick to keep this film only on the project page." }))));
    return it;
  }

  function paint() {
    clear(list);
    items.forEach(function (it, i) {
      it.head.textContent = items.length > 1 ? "Film " + (i + 1) + (i === 0 ? " · plays first" : "") : "Film";
      it.up.hidden = i === 0;
      it.title.placeholder = (titleOf() || "Project name") + (items.length > 1 ? " · Film " + (i + 1) : "");
      list.appendChild(it.el);
    });
    if (!items.length) list.appendChild(h("div", { class: "pempty", text: "No film yet. This project page stays photos only until you add one." }));
    addBtn.hidden = items.length >= 2;
  }

  (F.initialVideos || []).slice(0, 2).forEach(function (v) { items.push(makeItem(v)); });
  paint();

  return {
    el: h("div", { class: "films" },
      h("p", { class: "hint", text: "The film shows first on the project page, right under the title, nearly full width. Add a second one and a small switcher appears inside the picture. " + FILM_TIPS }),
      list, h("div", { class: "row" }, addBtn, h("small", { class: "hint", text: "Up to 2 per project." })), err),
    collect: function () {
      var out = [];
      items.forEach(function (it) {
        var id = it.video.get(), t = it.title.value.trim();
        if (!id && !t) return; // an empty box is ignored
        out.push({ id: id, title: it.title.value, thumb: it.thumb.get(), feature: it.feature });
      });
      return out;
    },
    refreshNames: function () { paint(); },
  };
}

/* ---------------------------------------------------------------- films without a project */
var FLM = { items: [], loaded: false };

function viewFilmList(host) {
  var list = h("div", { class: "plist" });
  var tabs = h("div", { class: "tabs", role: "tablist" });
  var st = "all";
  function paint() {
    clear(tabs);
    [["all", "All"], ["published", "Shown"], ["draft", "Hidden (draft)"]].forEach(function (t) {
      var n = FLM.items.filter(function (f) { return t[0] === "all" || f.status === t[0]; }).length;
      tabs.appendChild(h("button", { class: "tab" + (st === t[0] ? " on" : ""), type: "button", role: "tab", "aria-selected": st === t[0] ? "true" : "false", text: t[1] + " " + n, onclick: function () { st = t[0]; paint(); } }));
    });
    clear(list);
    var rows = FLM.items.filter(function (f) { return st === "all" || f.status === st; });
    if (!rows.length) {
      list.appendChild(h("div", { class: "empty" }, h("p", { text: FLM.items.length ? "Nothing here." : "No extra films yet. Films inside a project already appear on Featured films by themselves." }),
        FLM.items.length ? null : h("a", { class: "btn primary", href: "#/films/new", text: "Add a film" })));
      return;
    }
    rows.forEach(function (f) {
      list.appendChild(h("a", { class: "prow frow", href: "#/films/" + f.id },
        h("span", { class: "pthumb" }, (f.thumbTok || f.tok) ? h("img", { src: previewSrc(f.thumbTok || f.tok, 200), alt: "", loading: "lazy", onerror: function (e) { e.target.classList.add("bad"); } }) : h("span", { class: "noimg", text: "No preview" })),
        h("span", { class: "pmain" }, h("b", { text: f.title }), h("small", { text: [f.label, f.date ? fmtDate(f.date) : ""].filter(Boolean).join("  ·  ") })),
        h("span", { class: "pflags" }, chip(f.status === "published" ? "Shown" : "Hidden", f.status === "published" ? "published" : "draft")),
        h("span", { class: "pmeta", text: "" }),
        h("span", { class: "pmeta", text: (f.updatedBy ? f.updatedBy + ", " : "") + ago(f.updatedAt) })));
    });
  }
  host.appendChild(h("div", { class: "head" },
    h("div", {}, h("h1", { text: "Films" }), h("p", { class: "sub", text: "Films that are not part of a project: a showreel, a brand video, a behind the scenes. Films inside a project show on Featured films automatically, so they are not listed here." })),
    h("a", { class: "btn primary", href: "#/films/new", text: "+ New film" })));
  host.appendChild(h("div", { class: "toolbar" }, tabs));
  host.appendChild(list);
  host.appendChild(h("p", { class: "hint", text: "To hide a film that belongs to a project, open the project and untick “Show on Featured films”." }));
  if (FLM.loaded) paint();
  api("films.list").then(function (j) {
    if (!j.ok) { clear(list); list.appendChild(h("p", { class: "err", text: j.message || "Could not load films." })); return; }
    FLM.items = j.films; FLM.loaded = true; paint();
  });
}

function viewFilmForm(host, id) {
  host.appendChild(h("p", { class: "sub", text: "Loading…" }));
  var load = id ? api("films.list") : Promise.resolve(null);
  load.then(function (r) {
    clear(host);
    var f = null;
    if (id) {
      if (!r.ok) { host.appendChild(h("div", { class: "empty" }, h("p", { text: r.message || "Could not open this film." }), h("a", { class: "btn", href: "#/films", text: "Back to films" }))); return; }
      FLM.items = r.films; FLM.loaded = true;
      f = r.films.filter(function (x) { return x.id === id; })[0];
      if (!f) { host.appendChild(h("div", { class: "empty" }, h("p", { text: "That film was not found. It may have been deleted." }), h("a", { class: "btn", href: "#/films", text: "Back to films" }))); return; }
    }
    buildFilmForm(host, f);
  });
}

function buildFilmForm(host, f) {
  S.dirty = false;
  var base = f ? f.updatedAt : "";
  var dirty = function () { S.dirty = true; saveBar.classList.add("dirty"); };
  var on = function (el) { el.addEventListener("input", dirty); el.addEventListener("change", dirty); return el; };

  var title = on(h("input", { type: "text", maxlength: "100", value: f ? f.title : "", placeholder: "e.g. 2026 Showreel" }));
  var label = on(h("input", { type: "text", maxlength: "80", value: f ? f.label : "", placeholder: "e.g. Brand film  ·  2026" }));
  var video = drivePick({ label: "Film link", kind: "video", value: f ? { id: f.video, tok: f.tok } : null, placeholder: "Paste the Google Drive link of the film", onChange: function (c, typing) { dirty(); if (!typing) thumb.refresh(); } });
  var thumb = thumbChooser({ F: null, thumb: f && f.thumb ? { id: f.thumb, tok: f.thumbTok } : null, videoTok: function () { var c = video.cur(); return c ? c.tok : ""; }, onChange: dirty });
  var date = on(h("input", { type: "date", value: f ? f.date : "" }));
  var link = on(h("input", { type: "text", maxlength: "500", value: f ? f.link : "", placeholder: "https://…  (optional)" }));
  var status = on(h("select", { value: f ? f.status : "published" },
    h("option", { value: "published", text: "Shown on the website" }),
    h("option", { value: "draft", text: "Hidden: only the team sees it" })));
  status.value = f ? f.status : "published";

  var err = h("p", { class: "err", role: "alert" });
  var form = h("form", { class: "pform", novalidate: true });

  function save(btn, publishAfter) {
    err.textContent = ""; showFieldErrors(form, {});
    busy(btn, true, "Saving…");
    var film = { title: title.value, label: label.value, video: video.get(), thumb: thumb.get(), date: date.value, link: link.value, status: status.value };
    return api("films.save", { id: f ? f.id : undefined, base: f ? base : undefined, film: film }).then(function (j) {
      if (!j.ok) {
        busy(btn, false);
        if (j.fields) { showFieldErrors(form, j.fields); err.textContent = "Please fix the marked fields."; } else err.textContent = j.message || "Could not save.";
        return;
      }
      S.dirty = false; FLM.loaded = false; toast("Saved", "ok");
      var done = function () { busy(btn, false); refreshPublish(); if (!f) location.hash = "#/films/" + j.film.id; else route(); };
      if (publishAfter) api("publish").then(function (pj) { if (pj.ok) { S.publish = pj.publish; toast("Publishing started. It will be live in about a minute.", "ok"); } else toast(pj.message || "Saved, but could not start publishing.", "warn"); done(); });
      else done();
    });
  }
  var saveBtn = h("button", { class: "btn", type: "button", text: "Save", onclick: function () { save(saveBtn, false); } });
  var pubBtn = h("button", { class: "btn primary", type: "button", text: "Save & publish to site", onclick: function () { save(pubBtn, true); }, disabled: !S.config.publish, title: S.config.publish ? "" : "Publishing is not connected yet (see README-SETUP)" });
  var saveBar = h("div", { class: "savebar" }, h("a", { class: "btn ghost", href: "#/films", text: "Back" }), h("span", { class: "grow" }), err, saveBtn, pubBtn);

  var side = [];
  if (f) {
    var acts = [];
    acts.push(h("button", { class: "btn", type: "button", text: f.status === "published" ? "Hide from the website" : "Show on the website", onclick: function () {
      api("films.setStatus", { id: f.id, status: f.status === "published" ? "draft" : "published" }).then(function (j) { if (j.ok) { S.dirty = false; FLM.loaded = false; toast("Updated. Publish to apply it.", "ok"); refreshPublish(); route(); } else toast(j.message, "bad"); });
    } }));
    if (S.user.role === "owner") acts.push(h("button", { class: "btn danger", type: "button", text: "Delete forever", onclick: function () {
      confirmBox({ title: "Delete “" + f.title + "”?", body: "This removes it from the list. The video file stays in Google Drive. Hiding it is safer if you are not sure.", ok: "Delete forever", danger: true }).then(function (y) {
        if (y) api("films.delete", { id: f.id }).then(function (j) { if (j.ok) { S.dirty = false; FLM.loaded = false; toast("Deleted", "ok"); refreshPublish(); location.hash = "#/films"; } else toast(j.message, "bad"); });
      });
    } }));
    side.push(h("section", { class: "card" }, h("h3", { text: "This film" }), h("div", { class: "row wrap" }, acts)));
  }

  form.appendChild(h("section", { class: "card" }, h("h2", { text: "Film" }),
    field("Name", title, "Shown on the player and under the thumbnail.", "title"),
    field("Small line (optional)", label, "Shown under the name instead of a project name, for example “Brand film · 2026”.", "label"),
    h("div", { class: "field", "data-field": "video" }, h("span", { class: "lbl", text: "Film (from Google Drive)" }), video.el, h("small", { class: "hint", text: FILM_TIPS }), h("small", { class: "ferr", role: "alert" })),
    h("div", { class: "field", "data-field": "thumb" }, h("span", { class: "lbl", text: "Thumbnail" }), thumb.el, h("small", { class: "ferr", role: "alert" }))));
  form.appendChild(h("section", { class: "card" }, h("h2", { text: "Where it shows" }),
    h("div", { class: "grid2" }, field("Date (optional)", date, "Films are listed newest first. Leave empty to put it with the oldest.", "date"), field("Status", status, "Only films that are Shown reach the website.", "status")),
    field("Link (optional)", link, "A “Visit” link on the player, for example the brand's page. Must start with https://", "link")));

  host.appendChild(h("div", { class: "head" }, h("div", {}, h("h1", { text: f ? "Edit film" : "New film" }), h("p", { class: "sub", text: f ? f.title : "Not part of a project. It shows on Featured films." }))));
  host.appendChild(h("div", { class: "split" }, h("div", { class: "main" }, form), h("aside", { class: "side" }, side)));
  host.appendChild(saveBar);
  title.focus();
}
