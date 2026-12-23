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
    tok: function () { return mode !== "auto" && thumb && thumb.tok ? thumb.tok : ""; },
    refresh: show,
  };
}

/* ---------------------------------------------------------------- the Films card of the project form */
var MAX_FILMS = 30;
function filmsEditor(F, dirty, titleOf) {
  var items = [];
  var list = h("div", { class: "flist" });
  var addBtn = h("button", { class: "btn", type: "button", text: "Add a film", onclick: function () {
    if (items.length >= MAX_FILMS) return;
    items.forEach(function (x) { x.shut = true; });
    var it = makeItem({}); it.shut = false; items.push(it); paint(); dirty(); it.video.input.focus();
  } });
  var count = h("small", { class: "hint" });
  var err = h("div", { class: "field", "data-field": "videos" }, h("small", { class: "ferr", role: "alert" }));

  function makeItem(v) {
    var it = { feature: v.feature !== false, shut: false };
    it.video = drivePick({ label: "Film link", kind: "video", value: v.id ? { id: v.id, tok: v.tok } : null, placeholder: "Paste the Google Drive link of the film",
      onChange: function (c, typing) { dirty(); if (!typing) { it.thumb.refresh(); mini(); } } });
    it.title = h("input", { type: "text", maxlength: "80", value: v.title || "", "aria-label": "Film name" });
    it.title.addEventListener("input", function () { dirty(); mini(); });
    it.thumb = thumbChooser({ F: F, thumb: v.thumb ? { id: v.thumb, tok: v.thumbTok } : null, videoTok: function () { var c = it.video.cur(); return c ? c.tok : ""; }, onChange: function () { dirty(); mini(); } });
    it.fe = h("input", { type: "checkbox", checked: it.feature });
    it.fe.addEventListener("change", function () { it.feature = it.fe.checked; dirty(); mini(); });
    it.head = h("b", { class: "fh" });
    it.mimg = h("img", { alt: "", draggable: "false" });
    it.mname = h("span", { class: "fmname" });
    it.mflag = h("span", { class: "fmf" });
    it.up = h("button", { class: "btn sm", type: "button", "aria-label": "Move this film earlier", onclick: function () { var i = items.indexOf(it); if (i > 0) { items.splice(i, 1); items.splice(i - 1, 0, it); flip(list, paint); dirty(); } } }, aic("up"));
    it.down = h("button", { class: "btn sm", type: "button", "aria-label": "Move this film later", onclick: function () { var i = items.indexOf(it); if (i < items.length - 1) { items.splice(i, 1); items.splice(i + 1, 0, it); flip(list, paint); dirty(); } } }, aic("down"));
    it.tog = h("button", { class: "btn sm", type: "button", onclick: function () { it.shut = !it.shut; it.el.classList.toggle("shut", it.shut); it.tog.textContent = it.shut ? "Edit" : "Close"; it.tog.setAttribute("aria-expanded", it.shut ? "false" : "true"); } });
    it.rm = h("button", { class: "btn sm danger", type: "button", text: "Remove", onclick: function () {
      confirmBox({ title: "Remove this film from the project?", body: "The file stays in Google Drive. It just stops showing on the website after you save and publish.", ok: "Remove", danger: true }).then(function (y) {
        if (y) { items.splice(items.indexOf(it), 1); paint(); dirty(); }
      });
    } });
    it.body = h("div", { class: "fbody" },
      h("div", { class: "field" }, h("span", { class: "lbl", text: "Film (from Google Drive)" }), it.video.el),
      h("div", { class: "field" }, h("label", {}, h("span", { class: "lbl", text: "Name (optional)" }), it.title), h("small", { class: "hint", text: "Shown on the player. Leave empty to use the project's name." })),
      h("div", { class: "field" }, h("span", { class: "lbl", text: "Thumbnail" }), it.thumb.el),
      h("label", { class: "check" }, it.fe, h("span", {}, h("b", { text: "Show on Featured films" }), h("small", { text: "On by default. Untick to keep this film only on the project page." }))));
    it.el = h("div", { class: "fitem" },
      h("div", { class: "fhead" }, h("span", { class: "fmini" }, it.mimg), h("span", { class: "fmt" }, it.head, it.mname), it.mflag, h("span", { class: "grow" }), it.up, it.down, it.tog, it.rm),
      collapsible(it.body));
    it.mini = mini;
    function mini() {
      var c = it.video.cur(), t = it.thumb.tok && it.thumb.tok();
      var tok = t || (c ? c.tok : "");
      if (tok) { it.mimg.hidden = false; it.mimg.src = previewSrc(tok, 120); } else { it.mimg.hidden = true; it.mimg.removeAttribute("src"); }
      it.mname.textContent = it.title.value.trim() || (c ? "Untitled film" : "No film link yet");
      it.mflag.textContent = it.feature ? "" : "Not on Featured films";
    }
    mini();
    return it;
  }
  function mini(it) { it.mini(); }

  function paint() {
    clear(list);
    items.forEach(function (it, i) {
      it.head.textContent = "Film " + (i + 1) + " of " + items.length + (i === 0 ? " · plays first" : "");
      it.up.disabled = i === 0; it.down.disabled = i === items.length - 1;
      it.up.hidden = it.down.hidden = items.length < 2;
      it.title.placeholder = (titleOf() || "Project name") + (items.length > 1 ? " · Film " + (i + 1) : "");
      it.el.classList.toggle("shut", it.shut);
      it.tog.textContent = it.shut ? "Edit" : "Close";
      it.tog.setAttribute("aria-expanded", it.shut ? "false" : "true");
      mini(it);
      list.appendChild(it.el);
    });
    if (!items.length) list.appendChild(h("div", { class: "pempty", text: "No film yet. This project page stays photos only until you add one." }));
    addBtn.disabled = items.length >= MAX_FILMS;
    count.textContent = items.length ? items.length + (items.length === 1 ? " film" : " films") + " in this project." : "";
  }

  (F.initialVideos || []).slice(0, MAX_FILMS).forEach(function (v) { items.push(makeItem(v)); });
  // with many films the card would be a mile long: start with only the first one open
  if (items.length > 2) items.forEach(function (it, i) { it.shut = i > 0; });
  paint();

  return {
    el: h("div", { class: "films" },
      h("p", { class: "hint", text: "The first film shows right under the title on the project page, nearly full width. Add as many as you need: with more than one, a small switcher appears inside the picture. " + FILM_TIPS }),
      list, h("div", { class: "row" }, withPlus(addBtn), count), err),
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
var FLM = { items: [], proj: [], loaded: false, top: "" };

function viewFilmList(host) {
  var main = h("div", {});
  function sw(on, label, fn) {
    var b = h("button", { class: "sw" + (on ? " on" : ""), type: "button", role: "switch", "aria-checked": on ? "true" : "false", "aria-label": label, onclick: function () { fn(b); } }, h("i", {}));
    return b;
  }
  function thumbCell(f) {
    var tok = f.thumbTok || f.tok;
    return h("span", { class: "pthumb" }, tok ? h("img", { src: previewSrc(tok, 200), alt: "", loading: "lazy", onerror: function (e) { e.target.classList.add("bad"); } }) : h("span", { class: "noimg", text: "No preview" }));
  }
  /* the big film at the top of the website's Films page: the newest one by itself, or one the team picks */
  function topCard() {
    var cands = [];
    FLM.items.forEach(function (f) { if (f.status === "published") cands.push({ id: f.video, name: f.title, from: "Own film" }); });
    FLM.proj.forEach(function (f) { if (f.feature && f.projectStatus === "published") cands.push({ id: f.id, name: f.title || (f.count > 1 ? f.projectTitle + " · Film " + (f.index + 1) : f.projectTitle), from: f.projectTitle }); });
    var picked = !!FLM.top && cands.some(function (c) { return c.id === FLM.top; });
    var missing = !!FLM.top && !picked; // chosen once, but that film is hidden or gone now: the website falls back to the newest
    var sel = h("select", { "aria-label": "Film for the top of the Films page" });
    cands.forEach(function (c) { sel.appendChild(h("option", { value: c.id, text: c.name + "  ·  " + c.from })); });
    if (picked) sel.value = FLM.top;
    var seg = h("div", { class: "seg", role: "group", "aria-label": "Top film" });
    var note = h("small", { class: "hint", role: "status" });
    function save(video, btnLike) {
      if (btnLike) btnLike.disabled = true;
      api("films.top", { video: video }).then(function (j) {
        if (btnLike) btnLike.disabled = false;
        if (!j.ok) { toast(j.message || "Could not save.", "bad"); return; }
        FLM.top = j.top; toast(video ? "Saved. That film will be the big one after you publish." : "Saved. The newest film will be the big one after you publish.", "ok"); refreshPublish(); paint();
      });
    }
    [["auto", "Automatic", "The newest film"], ["pick", "I choose", "Pick a film"]].forEach(function (m) {
      var on = m[0] === "pick" ? (picked || missing) : !FLM.top;
      var b = h("button", { type: "button", class: "sg" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", text: m[1], onclick: function (e) {
        if (m[0] === "auto") { if (FLM.top) save("", e.currentTarget); }
        else if (cands.length) { if (!picked) save(cands[0].id, e.currentTarget); }
        else toast("There is no film to pick yet. Add one first.", "warn");
      } });
      seg.appendChild(b);
    });
    sel.addEventListener("change", function () { save(sel.value, sel); });
    note.textContent = FLM.top ? (picked ? "This film is shown big at the top of the Films page, whatever its date." : "The film you chose is hidden or removed, so the website shows the newest film for now. Pick another one.") : "The most recent film is shown big at the top of the Films page. Pick “I choose” to put a specific film there instead.";
    return h("section", { class: "card topcard" }, h("h3", { text: "Big film at the top of the Films page" }), seg, (picked || missing) && cands.length ? h("div", { class: "topsel" }, sel) : null, note);
  }
  function paint() {
    clear(main);
    var own = FLM.items, pf = FLM.proj;
    var onSite = own.filter(function (f) { return f.status === "published"; }).length + pf.filter(function (f) { return f.feature && f.projectStatus === "published"; }).length;
    main.appendChild(h("p", { class: "sub", text: onSite + (onSite === 1 ? " film is" : " films are") + " on Featured films right now (after the next publish)." }));

    main.appendChild(topCard());

    // 1) films that belong to no project
    main.appendChild(h("h2", { class: "sech", text: "Not part of a project" }));
    var l1 = h("div", { class: "plist cols" });
    if (!own.length) l1.appendChild(h("div", { class: "empty" }, h("p", { text: "None yet. Use this for a showreel, a brand film or behind the scenes." }), h("a", { class: "btn primary", href: "#/films/new", text: "Add a film" })));
    own.forEach(function (f) {
      l1.appendChild(h("a", { class: "prow frow", href: "#/films/" + f.id },
        thumbCell(f),
        h("span", { class: "pmain" }, h("b", { text: f.title }), h("small", { text: [f.label, f.date ? fmtDate(f.date) : ""].filter(Boolean).join("  ·  ") })),
        h("span", { class: "pflags" }, chip(f.status === "published" ? "Shown" : "Hidden", f.status === "published" ? "published" : "draft")),
        h("span", { class: "pmeta", text: "" }),
        h("span", { class: "pmeta", text: (f.updatedBy ? f.updatedBy + ", " : "") + ago(f.updatedAt) })));
    });
    main.appendChild(l1);

    // 2) films inside projects: edited with the project, switched on or off here
    main.appendChild(h("h2", { class: "sech", text: "From projects" }));
    main.appendChild(h("p", { class: "hint", text: "These are added automatically when you put a film in a project. Use the switch to keep one off Featured films (it stays on its project page). To change the file, name or thumbnail, open the project." }));
    var l2 = h("div", { class: "plist cols" });
    if (!pf.length) l2.appendChild(h("div", { class: "empty" }, h("p", { text: "No project has a film yet. Open a project and add one in its Films card." })));
    pf.forEach(function (f) {
      var live = f.projectStatus === "published";
      var name = f.title || (f.count > 1 ? f.projectTitle + " · Film " + (f.index + 1) : f.projectTitle);
      l2.appendChild(h("div", { class: "prow frow pf" + (f.feature ? "" : " off") },
        thumbCell(f),
        h("span", { class: "pmain" }, h("b", { text: name }), h("small", {}, "From ", h("a", { href: "#/projects/" + f.projectId, text: f.projectTitle }), " · film " + (f.index + 1) + " of " + f.count)),
        h("span", { class: "pflags" }, live ? null : chip(f.projectStatus === "archived" ? "Project archived" : "Project is a draft", "draft")),
        h("span", { class: "pmeta", text: live ? "" : "Not on the site yet" }),
        h("span", { class: "pmeta swc" }, h("span", { text: f.feature ? "Featured" : "Off" }), sw(f.feature, "Show “" + name + "” on Featured films", function (b) {
          var next = !f.feature; b.disabled = true;
          api("films.feature", { id: f.projectId, video: f.id, feature: next }).then(function (j) {
            if (j.ok) { f.feature = next; toast(next ? "On Featured films. Publish to apply it." : "Off Featured films. Publish to apply it.", "ok"); refreshPublish(); PL.loaded = false; paint(); }
            else { b.disabled = false; toast(j.message || "Could not change it.", "bad"); }
          });
        }))));
    });
    main.appendChild(l2);
  }
  host.appendChild(h("div", { class: "head" },
    h("div", {}, h("h1", { text: "Films" }), h("p", { class: "sub", text: "Everything on the website's Featured films strip and Films page, in one place." })),
    h("a", { class: "btn primary", href: "#/films/new" }, aic("plus", 16), "New film")));
  host.appendChild(main);
  if (FLM.loaded) paint(); else main.appendChild(h("p", { class: "sub", text: "Loading…" }));
  api("films.list").then(function (j) {
    if (!j.ok) { clear(main); main.appendChild(h("p", { class: "err", text: j.message || "Could not load films." })); return; }
    FLM.items = j.films; FLM.proj = j.fromProjects || []; FLM.top = j.top || ""; FLM.loaded = true; paint();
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
