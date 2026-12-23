/* LUMO ADMIN: the photos of a project. Select many, drag them (one or the whole selection), click one to enlarge it, crop it.
   Cropping never touches the file in Drive: the crop is saved as four fractions of the picture, and the website cuts it out when it shows the photo. */
var CROP_PRESETS = [
  ["orig", "Original", null],
  ["sq", "Square", 1],
  ["p45", "Portrait 4:5", 4 / 5],
  ["p23", "Portrait 2:3", 2 / 3],
  ["l32", "Landscape 3:2", 3 / 2],
  ["w169", "Wide 16:9", 16 / 9],
  ["free", "Custom", 0],
];
var CROP_MIN = 0.05;
function r4(n) { return Math.round(n * 10000) / 10000; }
function cropEq(a, b) { return !a && !b || !!a && !!b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h; }
function cropShape(r) {
  var name = r > 1.04 ? "Landscape" : (r < 0.96 ? "Portrait" : "Square");
  var best = "", bd = 0.02;
  [[1, 1], [4, 5], [2, 3], [3, 2], [16, 9], [3, 4], [5, 4], [9, 16]].forEach(function (q) { var d = Math.abs(r - q[0] / q[1]); if (d < bd) { bd = d; best = q[0] + ":" + q[1]; } });
  return name + (best ? " " + best : " " + r.toFixed(2));
}

/* a photo as an <img>, with its crop applied when it has one (used in the grid, the card preview and the project preview) */
function cropImg(tok, w, crop, alt, onbad) {
  var img = h("img", { src: previewSrc(tok, w), alt: alt || "", loading: "lazy", draggable: "false" });
  if (onbad) img.addEventListener("error", onbad);
  if (!crop) return img;
  var fr = h("span", { class: "cfr" }, img);
  var lay = function () {
    if (!img.naturalWidth) return;
    var a = (crop.w / crop.h) * (img.naturalWidth / img.naturalHeight);
    fr.style.aspectRatio = String(a);
    if (a >= 1) { fr.style.width = "100%"; fr.style.height = "auto"; } else { fr.style.height = "100%"; fr.style.width = "auto"; }
    img.style.left = (-crop.x / crop.w * 100) + "%"; img.style.top = (-crop.y / crop.h * 100) + "%";
    img.style.width = (100 / crop.w) + "%"; img.style.height = (100 / crop.h) + "%";
  };
  img.addEventListener("load", lay); if (img.complete) lay();
  return fr;
}

/* a photo filling a box (like object-fit: cover), but showing only its cropped part. The box must be in the page and have position: relative and overflow: hidden. */
function coverImg(tok, w, crop, alt, onbad) {
  var img = h("img", { src: previewSrc(tok, w), alt: alt || "", loading: "lazy", draggable: "false" });
  if (onbad) img.addEventListener("error", onbad);
  if (!crop) return img;
  img.classList.add("cc");
  var lay = function () {
    var box = img.parentNode; if (!box || !img.naturalWidth) return;
    var r = box.getBoundingClientRect(); if (!r.width || !r.height) return;
    var k = r.width / r.height, ia = img.naturalWidth / img.naturalHeight, iw, ih;
    if ((crop.w * ia) / crop.h > k) { ih = 100 / crop.h; iw = 100 * ia / (crop.h * k); } else { iw = 100 / crop.w; ih = 100 * k / (crop.w * ia); }
    img.style.width = iw + "%"; img.style.height = ih + "%";
    img.style.left = (50 - (crop.x + crop.w / 2) * iw) + "%"; img.style.top = (50 - (crop.y + crop.h / 2) * ih) + "%";
  };
  img.addEventListener("load", lay); if (img.complete) setTimeout(lay, 0);
  return img;
}

function photosEditor(F, dirty) {
  F.crops = F.crops || {};
  var grid = h("div", { class: "pgrid" });
  var ta = h("textarea", { rows: "3", placeholder: "Paste Google Drive links or IDs here. Many at once is fine: one per line, or separated by commas or spaces.", "aria-label": "Photo links" });
  var note = h("p", { class: "hint", role: "status" });
  var addBtn = h("button", { class: "btn", type: "button", text: "Add photos" });
  var selBar = h("div", { class: "selbar", role: "toolbar", "aria-label": "Selected photos", hidden: true });
  var sel = {}, anchor = -1, group = [];

  function selIds() { return F.photos.filter(function (p) { return sel[p.id]; }).map(function (p) { return p.id; }); }
  function idx(id) { for (var i = 0; i < F.photos.length; i++) if (F.photos[i].id === id) return i; return -1; }
  function changed() { dirty(); paint(); }

  /* ---- ordering */
  function moveGroup(ids, target, after) { // ids keep their order; they are placed next to the target photo
    var set = {}; ids.forEach(function (x) { set[x] = 1; });
    var moving = F.photos.filter(function (p) { return set[p.id]; });
    var rest = F.photos.filter(function (p) { return !set[p.id]; });
    var at = target ? rest.map(function (p) { return p.id; }).indexOf(target) : rest.length - 1;
    var pos = at < 0 ? rest.length : at + (after || !target ? 1 : 0);
    F.photos = rest.slice(0, pos).concat(moving, rest.slice(pos));
    changed();
  }
  function move(from, to) { var x = F.photos.splice(from, 1)[0]; F.photos.splice(to, 0, x); changed(); }
  function nudge(dir) {
    var a = F.photos, n = a.length, i;
    if (dir < 0) { for (i = 1; i < n; i++) if (sel[a[i].id] && !sel[a[i - 1].id]) { var t = a[i]; a[i] = a[i - 1]; a[i - 1] = t; } }
    else { for (i = n - 2; i >= 0; i--) if (sel[a[i].id] && !sel[a[i + 1].id]) { var u = a[i]; a[i] = a[i + 1]; a[i + 1] = u; } }
    changed();
  }
  function toEdge(end) {
    var s = F.photos.filter(function (p) { return sel[p.id]; }), r = F.photos.filter(function (p) { return !sel[p.id]; });
    F.photos = end ? r.concat(s) : s.concat(r); changed();
  }
  function removeIds(ids) {
    var set = {}; ids.forEach(function (x) { set[x] = 1; });
    F.photos = F.photos.filter(function (p) { return !set[p.id]; });
    ids.forEach(function (x) { delete sel[x]; delete F.crops[x]; });
    changed();
  }
  function pick(i, e) { // tick or untick a photo; Shift ticks a whole run from the last one ticked
    var id = F.photos[i].id;
    if (e && e.shiftKey && anchor >= 0 && anchor < F.photos.length) {
      var a = Math.min(anchor, i), b = Math.max(anchor, i);
      for (var k = a; k <= b; k++) sel[F.photos[k].id] = true;
    } else { if (sel[id]) delete sel[id]; else sel[id] = true; anchor = i; }
    paint();
  }

  /* ---- one tile */
  function tile(ph, i) {
    var on = !!sel[ph.id], crop = F.crops[ph.id] || null;
    var t = h("div", { class: "ptile" + (i === 0 ? " first" : "") + (on ? " sel" : "") + (crop ? " cropped" : ""), draggable: "true", "data-id": ph.id });
    var chk = h("button", { class: "pchk", type: "button", "aria-pressed": on ? "true" : "false", "aria-label": (on ? "Unselect" : "Select") + " photo " + (i + 1), title: "Select (Shift selects a run)", text: on ? "✓" : "",
      onclick: function (e) { e.stopPropagation(); pick(i, e); } });
    var body = h("div", { class: "pimg", role: "button", tabindex: "0", "aria-label": "Enlarge photo " + (i + 1) + (crop ? " (cropped)" : ""), title: "Click to enlarge and crop" });
    if (ph.tok) body.appendChild(cropImg(ph.tok, crop ? 640 : 320, crop, "Photo " + (i + 1), function () { t.classList.add("bad"); t.setAttribute("title", "This photo will not load. In Google Drive set sharing to “Anyone with the link: Viewer”."); }));
    else body.appendChild(h("span", { class: "noimg", text: "No preview" }));
    body.addEventListener("click", function (e) { if (e.shiftKey || e.ctrlKey || e.metaKey) { pick(i, e); return; } openViewer(i); });
    body.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openViewer(i); } });
    t.appendChild(body); t.appendChild(chk);
    if (i === 0) t.appendChild(h("span", { class: "tbadge", text: "Thumbnail" }));
    if (crop) t.appendChild(h("span", { class: "tcrop", text: "Cropped" }));
    t.appendChild(h("span", { class: "tnum", text: String(i + 1) }));
    t.appendChild(h("div", { class: "tbtns" },
      i > 0 ? h("button", { type: "button", title: "Make this the thumbnail", "aria-label": "Make photo " + (i + 1) + " the thumbnail", onclick: function () { move(i, 0); } }, aic("star", 15)) : null,
      i > 0 ? h("button", { type: "button", title: "Move earlier", "aria-label": "Move photo " + (i + 1) + " earlier", onclick: function () { move(i, i - 1); } }, aic("left", 15)) : null,
      i < F.photos.length - 1 ? h("button", { type: "button", title: "Move later", "aria-label": "Move photo " + (i + 1) + " later", onclick: function () { move(i, i + 1); } }, aic("right", 15)) : null,
      h("button", { type: "button", title: "Enlarge and crop", "aria-label": "Crop photo " + (i + 1), onclick: function () { openViewer(i); } }, aic("crop", 15)),
      h("button", { type: "button", class: "x", title: "Remove", "aria-label": "Remove photo " + (i + 1), onclick: function () { removeIds([ph.id]); } }, aic("x", 15))));
    // dragging: a ticked photo takes every ticked photo with it, an unticked one goes alone
    t.addEventListener("dragstart", function (e) {
      group = on ? selIds() : [ph.id];
      [].forEach.call(grid.children, function (c) { if (group.indexOf(c.getAttribute("data-id")) >= 0) c.classList.add("drag"); });
      e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", "lumo-photos"); } catch (x) {}
      if (group.length > 1 && e.dataTransfer.setDragImage) {
        var g = h("div", { class: "dragghost", text: group.length + " photos" }); document.body.appendChild(g);
        e.dataTransfer.setDragImage(g, 20, 14); setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 0);
      }
    });
    t.addEventListener("dragend", function () { group = []; clearOver(); [].forEach.call(grid.children, function (c) { c.classList.remove("drag"); }); });
    t.addEventListener("dragover", function (e) {
      if (!group.length || group.indexOf(ph.id) >= 0) return;
      e.preventDefault(); e.dataTransfer.dropEffect = "move";
      var r = t.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2;
      clearOver(); t.classList.add(after ? "over-after" : "over-before");
    });
    t.addEventListener("dragleave", function (e) { if (!t.contains(e.relatedTarget)) t.classList.remove("over-before", "over-after"); });
    t.addEventListener("drop", function (e) {
      if (!group.length || group.indexOf(ph.id) >= 0) return;
      e.preventDefault(); e.stopPropagation();
      var r = t.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2, ids = group.slice(); group = [];
      moveGroup(ids, ph.id, after);
    });
    return t;
  }
  function clearOver() { [].forEach.call(grid.children, function (c) { c.classList.remove("over-before", "over-after"); }); }
  grid.addEventListener("dragover", function (e) { if (group.length && e.target === grid) { e.preventDefault(); } });
  grid.addEventListener("drop", function (e) { if (group.length && e.target === grid) { e.preventDefault(); var ids = group.slice(); group = []; moveGroup(ids, "", true); } });

  /* ---- the bar that appears when photos are ticked */
  function paintBar() {
    var ids = selIds(), n = ids.length;
    selBar.hidden = n === 0; clear(selBar);
    if (!n) return;
    var first = idx(ids[0]) === 0 && ids.every(function (x, k) { return idx(x) === k; });
    var last = ids.every(function (x, k) { return idx(x) === F.photos.length - ids.length + k; });
    selBar.appendChild(h("b", { class: "selcount", text: n + " selected" }));
    selBar.appendChild(h("button", { class: "btn ghost", type: "button", text: "Select all", onclick: function () { F.photos.forEach(function (p) { sel[p.id] = true; }); paint(); } }));
    selBar.appendChild(h("button", { class: "btn ghost", type: "button", text: "Clear", onclick: function () { sel = {}; anchor = -1; paint(); } }));
    selBar.appendChild(h("span", { class: "grow" }));
    selBar.appendChild(h("button", { class: "btn", type: "button", disabled: first, onclick: function () { nudge(-1); } }, aic("left", 16), "Earlier"));
    selBar.appendChild(h("button", { class: "btn", type: "button", disabled: last, onclick: function () { nudge(1); } }, "Later", aic("right", 16)));
    selBar.appendChild(h("button", { class: "btn", type: "button", text: "To the start", disabled: first, onclick: function () { toEdge(false); } }));
    selBar.appendChild(h("button", { class: "btn", type: "button", text: "To the end", disabled: last, onclick: function () { toEdge(true); } }));
    selBar.appendChild(h("button", { class: "btn danger", type: "button", text: "Remove", onclick: function () {
      confirmBox({ title: "Remove " + n + " photo" + (n === 1 ? "" : "s") + " from this project?", body: "They stay in Google Drive. You can add them again later.", ok: "Remove", danger: true }).then(function (y) { if (y) removeIds(selIds()); });
    } }));
  }

  function paint() {
    clear(grid);
    Object.keys(sel).forEach(function (id) { if (idx(id) < 0) delete sel[id]; });
    if (!F.photos.length) grid.appendChild(h("div", { class: "pempty", text: "No photos yet. Paste links below." }));
    F.photos.forEach(function (ph, i) { grid.appendChild(tile(ph, i)); });
    paintBar();
    (F.onPhotos || []).forEach(function (fn) { fn(); });
  }

  /* ---- the big view: enlarge, step through, crop */
  function openViewer(start) {
    var i = start, work = null, preset = "orig", nat = { w: 0, h: 0 };
    var img, wrap, hole, box, readout, chips, saveB, resetB, title, prevB, nextB, hintEl;
    var drag = null;

    function cur() { return F.photos[i]; }
    function lock() { var p = CROP_PRESETS.filter(function (q) { return q[0] === preset; })[0]; return p && p[2] ? p[2] : 0; } // width/height of the cropped picture, in pixels
    function fr() { return lock() && nat.w ? lock() * nat.h / nat.w : 0; } // the same ratio measured in fractions of the picture
    function place() {
      var show = !!work && !!nat.w;
      box.hidden = !show; hole.hidden = !show;
      if (show) {
        [box, hole].forEach(function (el) { el.style.left = work.x * 100 + "%"; el.style.top = work.y * 100 + "%"; el.style.width = work.w * 100 + "%"; el.style.height = work.h * 100 + "%"; });
        var rr = (work.w * nat.w) / (work.h * nat.h);
        readout.textContent = cropShape(rr) + "  ·  keeps " + Math.round(work.w * 100) + "% across, " + Math.round(work.h * 100) + "% down";
      } else readout.textContent = preset === "orig" ? "The whole photo shows. Pick a shape to crop." : "";
      var saved = F.crops[cur().id] || null;
      saveB.disabled = cropEq(work && { x: r4(work.x), y: r4(work.y), w: r4(work.w), h: r4(work.h) }, saved);
      resetB.disabled = saveB.disabled;
      [].forEach.call(chips.children, function (c) { var on = c.getAttribute("data-k") === preset; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on ? "true" : "false"); });
      box.classList.toggle("locked", !!lock());
    }
    function fit(ratioFrac, around) { // the biggest box of this shape that fits, a bit inside the edges, centred on the old box if there was one
      var w = 1, hh = 1 / ratioFrac;
      if (hh > 1) { hh = 1; w = ratioFrac; }
      w *= 0.94; hh *= 0.94;
      var cx = around ? around.x + around.w / 2 : 0.5, cy = around ? around.y + around.h / 2 : 0.5;
      return { x: Math.max(0, Math.min(1 - w, cx - w / 2)), y: Math.max(0, Math.min(1 - hh, cy - hh / 2)), w: w, h: hh };
    }
    function setPreset(k) {
      preset = k;
      if (k === "orig") work = null;
      else if (k === "free") work = work || { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
      else work = fit(fr() || 1, work);
      place();
    }
    function loadPhoto() {
      var ph = cur(), saved = F.crops[ph.id] || null;
      title.textContent = "Photo " + (i + 1) + " of " + F.photos.length;
      prevB.disabled = i === 0; nextB.disabled = i === F.photos.length - 1;
      nat = { w: 0, h: 0 }; img.classList.remove("bad"); work = saved ? { x: saved.x, y: saved.y, w: saved.w, h: saved.h } : null; preset = saved ? "free" : "orig";
      img.removeAttribute("src"); img.src = ph.tok ? previewSrc(ph.tok, 1600) : "";
      place();
    }
    function commit() { // keep the crop as drawn (an empty "Original" removes it)
      var ph = cur(); if (!ph) return;
      var c = work ? { x: r4(work.x), y: r4(work.y), w: r4(work.w), h: r4(work.h) } : null;
      if (c && c.x <= 0.002 && c.y <= 0.002 && c.w >= 0.996 && c.h >= 0.996) c = null;
      var was = F.crops[ph.id] || null;
      if (cropEq(c, was)) return false;
      if (c) F.crops[ph.id] = c; else delete F.crops[ph.id];
      dirty(); paint(); return true;
    }
    function go(d) { var ok = i + d >= 0 && i + d < F.photos.length; if (!ok) return; commit(); i += d; loadPhoto(); }

    /* dragging the box or one of its handles. Everything is in fractions of the picture, so it does not depend on the screen size. */
    function frac(e) { var r = wrap.getBoundingClientRect(); return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) }; }
    function down(e) {
      if (!work || (e.button != null && e.button !== 0)) return;
      var hd = e.target.getAttribute && e.target.getAttribute("data-h");
      var p = frac(e);
      drag = { mode: hd || "move", p: p, start: { x: work.x, y: work.y, w: work.w, h: work.h } };
      if (!lock() && preset !== "free") { preset = "free"; }
      try { box.setPointerCapture(e.pointerId); } catch (x) {}
      e.preventDefault();
    }
    function mv(e) {
      if (!drag || !work) return;
      var p = frac(e), s = drag.start, L = fr();
      if (drag.mode === "move") {
        work.x = Math.max(0, Math.min(1 - s.w, s.x + (p.x - drag.p.x))); work.y = Math.max(0, Math.min(1 - s.h, s.y + (p.y - drag.p.y)));
      } else {
        var m = drag.mode, ax = m.indexOf("w") >= 0 ? s.x + s.w : s.x, ay = m.indexOf("n") >= 0 ? s.y + s.h : s.y; // the corner or edge that stays put
        var movesX = m.indexOf("e") >= 0 || m.indexOf("w") >= 0, movesY = m.indexOf("n") >= 0 || m.indexOf("s") >= 0;
        var w = s.w, hh = s.h, x = s.x, y = s.y;
        if (L && movesX && movesY) { // corner with a fixed shape
          var dirX = p.x >= ax ? 1 : -1, dirY = p.y >= ay ? 1 : -1;
          var maxW = Math.min(dirX > 0 ? 1 - ax : ax, (dirY > 0 ? 1 - ay : ay) * L);
          w = Math.max(CROP_MIN * Math.max(1, L), Math.min(maxW, Math.max(Math.abs(p.x - ax), Math.abs(p.y - ay) * L))); hh = w / L;
          x = dirX > 0 ? ax : ax - w; y = dirY > 0 ? ay : ay - hh;
        } else {
          if (movesX) { var dx = p.x >= ax ? 1 : -1; w = Math.max(CROP_MIN, Math.min(dx > 0 ? 1 - ax : ax, Math.abs(p.x - ax))); x = dx > 0 ? ax : ax - w; }
          if (movesY) { var dy = p.y >= ay ? 1 : -1; hh = Math.max(CROP_MIN, Math.min(dy > 0 ? 1 - ay : ay, Math.abs(p.y - ay))); y = dy > 0 ? ay : ay - hh; }
        }
        work = { x: x, y: y, w: w, h: hh };
      }
      place();
    }
    function up() { drag = null; }
    function key(e) { // arrows move the box, Shift+arrows make it bigger or smaller
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d || !work) return;
      e.preventDefault(); e.stopPropagation();
      var st = 0.01, L = fr();
      if (e.shiftKey) {
        var grow = d[0] + d[1] > 0 ? 1 : -1, w = work.w + grow * st, hh = L ? w / L : work.h + grow * st;
        if (w < CROP_MIN || hh < CROP_MIN || work.x + w > 1 || work.y + hh > 1) return;
        work.w = w; work.h = hh;
      } else { work.x = Math.max(0, Math.min(1 - work.w, work.x + d[0] * st)); work.y = Math.max(0, Math.min(1 - work.h, work.y + d[1] * st)); }
      place();
    }

    return dialog(function (close) {
      img = h("img", { class: "vimg", alt: "" });
      img.addEventListener("load", function () { nat = { w: img.naturalWidth, h: img.naturalHeight }; if (preset !== "orig" && preset !== "free" && !work) setPreset(preset); place(); });
      img.addEventListener("error", function () { img.classList.add("bad"); hintEl.textContent = "This photo will not load. In Google Drive set sharing to “Anyone with the link: Viewer”."; });
      hole = h("div", { class: "vhole", hidden: true });
      var dim = h("div", { class: "vdim", "aria-hidden": "true" }, hole);
      box = h("div", { class: "vcbox", tabindex: "0", role: "group", "aria-label": "Crop area. Arrow keys move it. Shift and arrow keys make it bigger or smaller.", hidden: true });
      ["nw", "n", "ne", "e", "se", "s", "sw", "w"].forEach(function (d) { box.appendChild(h("i", { class: "vch " + d, "data-h": d })); });
      box.addEventListener("pointerdown", down); box.addEventListener("pointermove", mv); box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up); box.addEventListener("keydown", key);
      wrap = h("div", { class: "vwrap" }, img, dim, box);
      readout = h("p", { class: "vread", role: "status" });
      hintEl = h("p", { class: "hint" });
      chips = h("div", { class: "seg vchips", role: "group", "aria-label": "Crop shape" });
      CROP_PRESETS.forEach(function (q) { chips.appendChild(h("button", { class: "sg", type: "button", "data-k": q[0], "aria-pressed": "false", text: q[1], onclick: function () { setPreset(q[0]); } })); });
      title = h("h2", { class: "vtitle" });
      prevB = h("button", { class: "btn", type: "button", "aria-label": "Previous photo", onclick: function () { go(-1); } }, aic("left", 18));
      nextB = h("button", { class: "btn", type: "button", "aria-label": "Next photo", onclick: function () { go(1); } }, aic("right", 18));
      saveB = h("button", { class: "btn primary", type: "button", text: "Apply crop", onclick: function () { commit(); place(); toast("Crop saved for photo " + (i + 1) + ". Save the project to keep it.", "ok"); } });
      resetB = h("button", { class: "btn ghost", type: "button", text: "Undo changes", onclick: function () { loadPhoto(); } });
      var thumbB = h("button", { class: "btn", type: "button", text: "Make thumbnail", onclick: function () { commit(); var x = F.photos.splice(i, 1)[0]; F.photos.unshift(x); i = 0; dirty(); paint(); loadPhoto(); } });
      var rmB = h("button", { class: "btn danger", type: "button", text: "Remove photo", onclick: function () {
        var id = cur().id; removeIds([id]);
        if (!F.photos.length) { close(true); return; }
        i = Math.min(i, F.photos.length - 1); loadPhoto();
      } });
      var el = h("div", { class: "dbody vbody" },
        h("div", { class: "vhead" }, title, h("span", { class: "grow" }), prevB, nextB, h("button", { class: "btn", type: "button", text: "Done", onclick: function () { commit(); close(true); } })),
        h("div", { class: "vstage" }, wrap),
        h("div", { class: "vtools" },
          h("div", { class: "vcrop" }, h("span", { class: "lbl", text: "Crop" }), chips, readout, hintEl),
          h("div", { class: "row wrap vacts" }, saveB, resetB, h("span", { class: "grow" }), thumbB, rmB)),
        h("p", { class: "hint", text: "Cropping never changes the file in Drive. It only changes how the photo shows on the website. Drag the box to move it, drag its handles to resize. Esc closes without applying." }));
      el.addEventListener("keydown", function (e) {
        if (e.target === box || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
        if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); } else if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      });
      loadPhoto();
      return el;
    }, "big");
  }

  /* ---- adding photos */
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
    h("p", { class: "hint", text: "The first photo is the thumbnail. Click a photo to enlarge it and crop it. Tick the circle on several photos (Shift ticks a run), then drag any ticked photo to move them all, or use the bar that appears. ★ makes a photo the thumbnail." }),
    selBar, grid,
    h("div", { class: "addbox" }, h("label", { class: "lbl", text: "Add from Google Drive" }), ta,
      h("div", { class: "row" }, addBtn, note),
      h("small", { class: "hint", text: "Any link style works (share link, open link, or just the ID). The photos must be shared as “Anyone with the link”." + (S.config.drive ? " You can also paste a folder link to add every picture in it." : "") })));
  paint();
  return box;
}
