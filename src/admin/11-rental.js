/* LUMO ADMIN: the Rental page (the gear list on the website).
   Left: every item, grouped by what the visitor sees, with quick switches. Right: the editor of the chosen item.
   Pictures are LINKS only (Google Drive or any web address), so the database stays small. Built only with h(). */

var RT = { gear: [], rental: { catOrder: [], showStatus: [], catIcons: {} }, base: "", icons: [], sel: null, q: "", cat: "" };
var GLYPHS = { camera: "Camera", lens: "Lens", light: "Light panel", flash: "Flash", audio: "Microphone", support: "Stand", drone: "Drone", power: "Battery", trigger: "Trigger", umbrella: "Umbrella", prop: "Propeller", box: "Box" };

/* the categories in the order the website shows them: the saved order first (this includes categories added here that have no item yet), then the rest as they first appear */
function rtCats() {
  var out = RT.rental.catOrder.slice();
  RT.gear.forEach(function (g) { if (g.cat && out.indexOf(g.cat) < 0) out.push(g.cat); });
  return out;
}
function rtItem(key) { return RT.gear.filter(function (g) { return g.key === key; })[0] || null; }
function rtPayload(g, patch) {
  var o = { name: g.name, cat: g.cat, spec: g.spec, desc: g.desc, rate: g.rate, status: g.status, booked: g.booked, until: g.until, hidden: g.hidden,
    photos: g.photos.map(function (p) { return p.id; }), includes: g.includes.slice(), specs: g.specs.map(function (s) { return { k: s.k, v: s.v }; }), addons: g.addons.slice() };
  Object.keys(patch || {}).forEach(function (k) { o[k] = patch[k]; });
  return o;
}

function viewRental(host) {
  host.appendChild(h("p", { class: "sub", text: "Loading…" }));
  api("rental.get").then(function (j) {
    clear(host);
    if (!j.ok) { host.appendChild(h("div", { class: "empty" }, h("p", { text: j.message || "Could not load the rental gear." }), h("a", { class: "btn", href: "#/projects", text: "Back" }))); return; }
    RT.gear = j.gear; RT.rental = j.rental; RT.base = j.updatedAt; RT.icons = j.icons || Object.keys(GLYPHS); RT.sel = null; RT.q = ""; RT.cat = "";
    buildRental(host, j.seeded);
  });
}

function buildRental(host, seeded) {
  S.dirty = false;
  host.appendChild(h("div", { class: "head" },
    h("div", {}, h("h1", { text: "Rental gear" }), h("p", { class: "sub", text: "The gear people can add to a rental list on the website: names, photos, details, what pairs well, and what is booked." })),
    h("div", { class: "hbtns" },
      h("button", { class: "btn", type: "button", onclick: function () { openCats(); } }, aic("plus", 16), "Add a category"),
      h("button", { class: "btn primary", type: "button", onclick: function () { openItem("new"); } }, aic("plus", 16), "New item"))));
  if (!seeded) {
    host.appendChild(h("section", { class: "card" }, h("h3", { text: "Not copied into the admin yet" }),
      h("p", { class: "hint", text: "The gear you wrote in src/content/gear.js is copied here automatically the next time the site is built. Press Publish once (top right), wait a minute, then reload this page. Or start with an empty list now and add the items by hand." }),
      h("button", { class: "btn", type: "button", text: "Start with an empty list", onclick: function () { clear(host); buildRental(host, true); } })));
    return;
  }

  var catHost = h("div", {});
  var listHost = h("div", { class: "rlist" });
  var edHost = h("div", { class: "reditorbox" });
  var search = h("input", { type: "search", placeholder: "Search the gear", "aria-label": "Search the gear" });
  var catSel = h("select", { "aria-label": "Category" });
  var count = h("small", { class: "hint" });
  var shell = h("div", { class: "rshell" },
    h("div", { class: "rleft" }, h("div", { class: "toolbar" }, search, catSel), count, listHost),
    h("div", { class: "rright" }, edHost));
  host.appendChild(catHost);
  host.appendChild(shell);

  search.addEventListener("input", function () { RT.q = search.value.trim().toLowerCase(); paintList(); });
  catSel.addEventListener("change", function () { RT.cat = catSel.value; paintList(); });

  function paintFilter() {
    clear(catSel);
    catSel.appendChild(h("option", { value: "", text: "All categories" }));
    rtCats().forEach(function (c) { catSel.appendChild(h("option", { value: c, text: c })); });
    catSel.value = RT.cat;
    if (catSel.value !== RT.cat) { RT.cat = ""; catSel.value = ""; }
  }

  function quick(g, patch, btn) {
    if (RT.sel === g.key && S.dirty) { toast("You are editing this item. Change it in the form, or save first.", "warn"); return; }
    if (btn) btn.disabled = true;
    api("rental.save", { key: g.key, base: g.updatedAt, item: rtPayload(g, patch) }).then(function (j) {
      if (btn) btn.disabled = false;
      if (!j.ok) { toast(j.message || "Could not save.", "bad"); if (j.error === "stale") viewReloadRental(host); return; }
      RT.gear[RT.gear.indexOf(g)] = j.item; if (RT.sel === g.key) openItem(j.item.key, true);
      refreshPublish(); paintList();
    });
  }
  function sw(on, label, fn) { var b = h("button", { class: "sw" + (on ? " on" : ""), type: "button", role: "switch", "aria-checked": on ? "true" : "false", "aria-label": label, onclick: function () { fn(b); } }, h("i", {})); return b; }

  // move an item up or down among the items of the same category (the order is kept for the whole list)
  function move(g, dir) {
    var ids = RT.gear.map(function (x) { return x.id; });
    var same = RT.gear.filter(function (x) { return x.cat === g.cat; });
    var at = same.indexOf(g), other = same[at + dir];
    if (!other) return;
    var a = ids.indexOf(g.id), b = ids.indexOf(other.id);
    ids[a] = other.id; ids[b] = g.id;
    api("rental.reorder", { ids: ids }).then(function (j) {
      if (!j.ok) { toast(j.message || "Could not move it.", "bad"); return; }
      var by = {}; RT.gear.forEach(function (x) { by[x.id] = x; });
      RT.gear = ids.map(function (id) { return by[id]; });
      refreshPublish(); paintList();
    });
  }

  function paintList() {
    clear(listHost);
    paintFilter();
    var q = RT.q, cats = rtCats(), shown = 0;
    cats.forEach(function (c) {
      if (RT.cat && RT.cat !== c) return;
      var items = RT.gear.filter(function (g) { return g.cat === c && (!q || (g.name + " " + g.spec + " " + g.cat + " " + g.status).toLowerCase().indexOf(q) > -1); });
      if (!items.length) return;
      listHost.appendChild(h("h2", { class: "sech rcat", text: c + "  ·  " + items.length }));
      items.forEach(function (g, i) {
        shown++;
        var tok = g.photos[0] && g.photos[0].tok;
        var thumb = h("span", { class: "pthumb" }, tok ? h("img", { src: previewSrc(tok, 120), alt: "", loading: "lazy", onerror: function (e) { e.target.classList.add("bad"); } }) : h("span", { class: "noimg", text: g.photos.length ? "Web" : "No photo" }));
        var flags = h("span", { class: "pflags" });
        if (g.hidden) flags.appendChild(chip("Hidden", "draft"));
        if (g.booked) flags.appendChild(chip(g.until ? "Booked, back " + g.until : "Booked", "gold"));
        if (g.status) flags.appendChild(chip(g.status, "soft"));
        var main = h("button", { class: "rmain", type: "button", onclick: function () { openItem(g.key); } }, thumb, h("span", { class: "pmain" }, h("b", { text: g.name }), h("small", { text: g.spec || " " }), flags));
        var siblings = RT.gear.filter(function (x) { return x.cat === g.cat; });
        var up = h("button", { class: "btn sm", type: "button", "aria-label": "Move " + g.name + " up", disabled: siblings.indexOf(g) === 0, onclick: function () { move(g, -1); } }, aic("up"));
        var down = h("button", { class: "btn sm", type: "button", "aria-label": "Move " + g.name + " down", disabled: siblings.indexOf(g) === siblings.length - 1, onclick: function () { move(g, 1); } }, aic("down"));
        var bk = h("span", { class: "rsw" }, h("small", { text: "Booked" }), sw(g.booked, "Booked: " + g.name, function (b) { quick(g, { booked: !g.booked, until: g.booked ? "" : g.until }, b); }));
        var sh = h("span", { class: "rsw" }, h("small", { text: "Show" }), sw(!g.hidden, "Show on the website: " + g.name, function (b) { quick(g, { hidden: !g.hidden }, b); }));
        listHost.appendChild(h("div", { class: "prow ritem" + (RT.sel === g.key ? " sel" : "") + (g.hidden ? " off" : ""), "data-key": g.key }, main, h("div", { class: "racts" }, bk, sh, h("span", { class: "rmv" }, up, down))));
      });
    });
    if (!shown) listHost.appendChild(h("div", { class: "empty" }, h("p", { text: RT.gear.length ? "Nothing matches your search." : "No gear yet. Press “+ New item” to add the first one." })));
    count.textContent = RT.gear.length + " item" + (RT.gear.length === 1 ? "" : "s") + " · " + RT.gear.filter(function (g) { return !g.hidden; }).length + " shown on the website";
  }

  /* ---------------------------------------------------------------- categories and display */
  function openCats() {
    var d = catHost.querySelector("details");
    if (d && !d.open) d.open = true;
    var i = catHost.querySelector(".addcat input");
    if (d) d.scrollIntoView({ block: "start", behavior: "smooth" });
    if (i) setTimeout(function () { i.focus({ preventScroll: true }); }, 320);
  }
  function paintCats(keepOpen) {
    var was = catHost.querySelector("details"); if (was && was.open) keepOpen = true;
    clear(catHost);
    var order = rtCats(), icons = {}, labels = [], seenL = {};
    Object.keys(RT.rental.catIcons).forEach(function (k) { icons[k] = RT.rental.catIcons[k]; });
    RT.gear.forEach(function (g) { if (g.status && !seenL[g.status]) { seenL[g.status] = 1; labels.push(g.status); } });
    var shownL = RT.rental.showStatus.length ? RT.rental.showStatus.slice() : labels.slice();
    var body = h("div", { class: "catbody" });
    var err = h("p", { class: "err", role: "alert" });
    var changed = false;
    function mark() { changed = true; saveBtn.disabled = false; }
    function glyphSelect(label) {
      var sel = h("select", { "aria-label": label }, h("option", { value: "", text: "Automatic icon" }));
      RT.icons.forEach(function (k) { sel.appendChild(h("option", { value: k, text: GLYPHS[k] || k })); });
      return sel;
    }
    function paint() {
      clear(body);
      order.forEach(function (c, i) {
        var n = RT.gear.filter(function (g) { return g.cat === c; }).length;
        var sel = glyphSelect("Icon for " + c);
        sel.value = icons[c] || "";
        sel.addEventListener("change", function () { if (sel.value) icons[c] = sel.value; else delete icons[c]; mark(); });
        var rm = n ? null : h("button", { class: "btn sm danger", type: "button", "aria-label": "Remove the empty category " + c, onclick: function () {
          order.splice(order.indexOf(c), 1); delete icons[c]; mark();
          var row = rm.closest(".catrow"); leave(row, paint);
        } }, aic("x"));
        body.appendChild(h("div", { class: "catrow", "data-cat": c },
          h("span", { class: "cname" }, h("b", { text: c }), h("span", { class: "cnote" }, h("small", { text: n ? n + " item" + (n === 1 ? "" : "s") : "No items yet, so it is not on the website" }), rm)), sel,
          h("button", { class: "btn sm", type: "button", "aria-label": "Move " + c + " earlier", disabled: i === 0, onclick: function () { order.splice(i, 1); order.splice(i - 1, 0, c); mark(); flip(body, paint); } }, aic("up")),
          h("button", { class: "btn sm", type: "button", "aria-label": "Move " + c + " later", disabled: i === order.length - 1, onclick: function () { order.splice(i, 1); order.splice(i + 1, 0, c); mark(); flip(body, paint); } }, aic("down")),
          h("button", { class: "btn sm", type: "button", text: "Rename", onclick: function () { renameCat(c); } })));
      });
      if (!order.length) body.appendChild(h("small", { class: "hint", text: "No categories yet. Add one above, or type a new one when you add an item." }));
      if (labels.length > 1) {
        body.appendChild(h("h4", { class: "sub4", text: "Which labels show on the website" }));
        var row = h("div", { class: "lblrow" });
        labels.forEach(function (l) {
          var cb = h("input", { type: "checkbox", checked: shownL.indexOf(l) > -1 });
          cb.addEventListener("change", function () { if (cb.checked) { if (shownL.indexOf(l) < 0) shownL.push(l); } else shownL = shownL.filter(function (x) { return x !== l; }); mark(); });
          row.appendChild(h("label", { class: "check" }, cb, h("span", {}, h("b", { text: l }))));
        });
        body.appendChild(row);
        body.appendChild(h("small", { class: "hint", text: "Untick a label to keep those items off the website (they stay here). Items with no label always show." }));
      }
    }
    // saves the whole card (order, icons, labels), used by "Save categories" and by "Add category"
    function persist(btn, ok, fail) {
      err.textContent = "";
      var all = labels.every(function (l) { return shownL.indexOf(l) > -1; });
      btn.disabled = true;
      api("rental.settings", { base: RT.base, settings: { catOrder: order, showStatus: all ? [] : shownL, catIcons: icons } }).then(function (j) {
        if (!j.ok) { btn.disabled = false; err.textContent = j.message || "Could not save."; if (fail) fail(); if (j.error === "stale") viewReloadRental(host); return; }
        RT.rental = j.rental; RT.base = j.updatedAt; changed = false; saveBtn.disabled = true; btn.disabled = btn === saveBtn;
        refreshPublish(); paintFilter(); paintList(); if (ok) ok();
      });
    }
    var saveBtn = h("button", { class: "btn", type: "button", text: "Save categories", disabled: true, onclick: function () {
      busy(saveBtn, true, "Saving…");
      persist(saveBtn, function () { busy(saveBtn, false); saveBtn.disabled = true; toast("Saved. Publish to apply it.", "ok"); }, function () { busy(saveBtn, false); });
    } });

    /* adding a new category: a name and (optionally) an icon, saved straight away so it can be picked when adding an item */
    var newName = h("input", { type: "text", maxlength: "40", placeholder: "New category, e.g. Gimbals", "aria-label": "New category name", autocomplete: "off" });
    var newIcon = glyphSelect("Icon for the new category");
    var addErr = h("p", { class: "err", role: "alert" });
    var addBtn = h("button", { class: "btn primary", type: "button", onclick: function () { addCat(); } }, aic("plus", 16), "Add category");
    function addCat() {
      addErr.textContent = "";
      var nm = newName.value.trim().replace(/\s+/g, " ");
      if (!nm) { addErr.textContent = "Type a name for the new category."; newName.focus(); return; }
      if (order.some(function (c) { return c.toLowerCase() === nm.toLowerCase(); })) { addErr.textContent = "You already have a category called “" + nm + "”."; newName.focus(); return; }
      order.push(nm); if (newIcon.value) icons[nm] = newIcon.value;
      persist(addBtn, function () {
        newName.value = ""; newIcon.value = ""; addBtn.disabled = false;
        paint(); var rows = body.querySelectorAll(".catrow"); if (rows.length) justAdded(rows[rows.length - 1]);
        toast("“" + nm + "” added. Choose it when you add or edit an item. Publish to apply.", "ok");
      }, function () { order.pop(); delete icons[nm]; addErr.textContent = err.textContent; err.textContent = ""; });
    }
    newName.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); addCat(); } });
    var addRow = h("div", { class: "addcat" }, h("div", { class: "addrow" }, newName, newIcon, addBtn), addErr);

    paint();
    var det = h("details", { class: "card catcard" }, h("summary", { text: "Categories and what shows on the page" }),
      h("p", { class: "hint", text: "The buttons on the Rental page, in this order. Add a new category here, pick an icon for each, rename one (items move with it), or hide items by label." }),
      addRow, body, h("div", { class: "row" }, saveBtn, err));
    if (keepOpen) det.open = true;
    catHost.appendChild(det);
  }
  function renameCat(from) {
    dialog(function (close) {
      var input = h("input", { type: "text", maxlength: "40", value: from, "aria-label": "New category name" });
      var e = h("p", { class: "err", role: "alert" });
      var go = function () {
        var to = input.value.trim(); if (!to) { e.textContent = "Type a name."; return; } if (to === from) { close(false); return; }
        api("rental.renameCat", { from: from, to: to }).then(function (j) {
          if (!j.ok) { e.textContent = j.message || "Could not rename."; return; }
          close(true); toast("Renamed. Publish to apply it.", "ok"); refreshPublish();
          RT.gear = j.gear; RT.rental = j.rental; RT.base = j.updatedAt; RT.cat = ""; paintCats(true); paintList(); if (RT.sel) openItem(RT.sel, true);
        });
      };
      input.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); go(); } });
      return h("div", { class: "dbody" }, h("h2", { text: "Rename “" + from + "”" }), h("p", { text: "Every item in it moves to the new name. Give the name of another category to merge them." }), input, e,
        h("div", { class: "dbtns" }, h("button", { class: "btn", type: "button", text: "Cancel", onclick: function () { close(false); } }), h("button", { class: "btn primary", type: "button", text: "Rename", onclick: go })));
    });
  }

  /* ---------------------------------------------------------------- the editor of one item */
  function openItem(key, quiet) {
    if (!quiet && S.dirty && !window.confirm("You have unsaved changes on this item. Leave it and lose them?")) return;
    S.dirty = false; RT.sel = key;
    clear(edHost);
    shell.classList.add("editing");
    var g = key === "new" ? null : rtItem(key);
    if (key !== "new" && !g) { RT.sel = null; shell.classList.remove("editing"); return; }
    buildItem(g);
    markSel();
    if (!quiet) edHost.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  function closeItem() {
    if (S.dirty && !window.confirm("You have unsaved changes on this item. Leave it and lose them?")) return;
    S.dirty = false; RT.sel = null; shell.classList.remove("editing"); clear(edHost); markSel();
  }
  // choosing an item only moves the highlight (the rows stay, so the highlight glides instead of the whole list flashing)
  function markSel() { [].forEach.call(listHost.querySelectorAll(".ritem"), function (r) { r.classList.toggle("sel", r.getAttribute("data-key") === RT.sel); }); }

  function buildItem(g, draft) {
    var d = draft || g || { name: "", cat: RT.cat || rtCats()[0] || "", spec: "", desc: "", rate: "", status: "", booked: false, until: "", hidden: false, photos: [], includes: [], specs: [], addons: [] };
    var isNew = !g;
    var dirty = function () { S.dirty = true; bar.classList.add("dirty"); };
    var on = function (el) { el.addEventListener("input", dirty); el.addEventListener("change", dirty); return el; };
    var form = h("form", { class: "pform ritemform", novalidate: true, onsubmit: function (e) { e.preventDefault(); } });
    var err = h("p", { class: "err", role: "alert" });
    var box = function (name, label, node, hint) { return h("div", { class: "field", "data-field": name }, label ? h("span", { class: "lbl", text: label }) : null, node, hint ? h("small", { class: "hint", text: hint }) : null, h("small", { class: "ferr", role: "alert" })); };

    var name = on(h("input", { type: "text", maxlength: "80", value: d.name, placeholder: "e.g. Sony A6700 Body" }));
    var catList = h("datalist", { id: "rtCatList" }); rtCats().forEach(function (c) { catList.appendChild(h("option", { value: c })); });
    var cat = on(h("input", { type: "text", maxlength: "40", value: d.cat, list: "rtCatList", placeholder: "Pick one or type a new category", autocomplete: "off" }));
    var spec = on(h("input", { type: "text", maxlength: "200", value: d.spec, placeholder: "One line under the name" }));
    var rate = on(h("input", { type: "text", maxlength: "60", value: d.rate, placeholder: "Rate on request" }));
    var stList = h("datalist", { id: "rtStList" }); ["owned", "suggested"].concat(RT.gear.map(function (x) { return x.status; })).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).forEach(function (s) { stList.appendChild(h("option", { value: s })); });
    var status = on(h("input", { type: "text", maxlength: "24", value: d.status, list: "rtStList", placeholder: "owned, suggested… (optional)", autocomplete: "off" }));
    var desc = on(h("textarea", { rows: "4", maxlength: "900", placeholder: "A longer description, shown when someone opens the item" })); desc.value = d.desc;
    var booked = h("input", { type: "checkbox", checked: d.booked });
    var until = on(h("input", { type: "text", maxlength: "30", value: d.until, placeholder: "e.g. Oct 25" }));
    var untilBox = box("until", "Back on", until, "Shown as “Booked, back Oct 25”.");
    var hidden = h("input", { type: "checkbox", checked: d.hidden });
    booked.addEventListener("change", function () { untilBox.hidden = !booked.checked; dirty(); });
    hidden.addEventListener("change", dirty);
    untilBox.hidden = !d.booked;

    var photos = rowsEditor({ items: d.photos, max: 12, addLabel: "+ Add a photo", onChange: dirty, make: function (it) {
      var pick = drivePick({ label: "Photo", kind: "image", aspect: "logo", web: true, mini: true, value: it.id ? { id: it.id, tok: it.tok } : null, placeholder: "Drive link or web image address", onChange: dirty });
      return { el: pick.el, get: pick.get, val: pick.cur };
    } });
    var many = h("textarea", { rows: "3", placeholder: "Paste several photo links here, one per line (Drive links or web image addresses)", "aria-label": "Paste several photo links" });
    var manyNote = h("small", { class: "hint", role: "status" });
    var manyBtn = h("button", { class: "btn sm", type: "button", text: "Add these photos", onclick: function () {
      var text = many.value.trim(); if (!text) return;
      var web = [], rest = [];
      text.split(/[\s,]+/).filter(Boolean).forEach(function (t) { var w = webPicture(t); if (w && w.url) web.push(w.url); else if (!w) rest.push(t); });
      var added = 0, push = function (id, tok) { if (photos.push({ id: id, tok: tok || "" })) added++; };
      web.forEach(function (u) { push(u, ""); });
      var done = function () { many.value = ""; manyNote.textContent = added ? added + " photo" + (added === 1 ? "" : "s") + " added." : "Nothing could be added (12 photos at most, and only Drive links or https:// addresses)."; };
      if (!rest.length) { done(); return; }
      manyNote.textContent = "Checking the links…";
      api("photos.resolve", { text: rest.join(" ") }).then(function (j) { if (j.ok) (j.files || []).forEach(function (f) { push(f.id, f.tok); }); done(); });
    } });
    var includes = on(h("textarea", { rows: "4", maxlength: "1200", placeholder: "One per line: Camera body, Body cap, Strap" })); includes.value = d.includes.join("\n");
    var specs = pairsEditor(d.specs, { max: 12, addLabel: "+ Add a spec", kPh: "Label (Sensor)", vPh: "Value (APS-C)", kMax: 40, vMax: 100, onChange: dirty });

    // "Pairs well with": chips of the chosen items and a menu of every other item
    var addons = d.addons.slice();
    var chips = h("div", { class: "chips" });
    var pickSel = h("select", { "aria-label": "Add a pairing" });
    function paintAddons() {
      clear(chips);
      addons.forEach(function (id) {
        var o = RT.gear.filter(function (x) { return x.id === id; })[0];
        chips.appendChild(h("span", { class: "chip gold addchip" }, o ? o.name : id, h("button", { type: "button", "aria-label": "Remove " + (o ? o.name : id), onclick: function () { addons = addons.filter(function (x) { return x !== id; }); paintAddons(); dirty(); } }, aic("x", 12))));
      });
      if (!addons.length) chips.appendChild(h("small", { class: "hint", text: "Nothing paired yet." }));
      clear(pickSel);
      pickSel.appendChild(h("option", { value: "", text: addons.length >= 8 ? "That is the most (8)" : "Add a pairing…" }));
      rtCats().forEach(function (c) {
        var og = h("optgroup", { label: c }), n = 0;
        RT.gear.forEach(function (x) { if (x.cat === c && (!g || x.id !== g.id) && addons.indexOf(x.id) < 0) { og.appendChild(h("option", { value: x.id, text: x.name })); n++; } });
        if (n) pickSel.appendChild(og);
      });
      pickSel.value = ""; pickSel.disabled = addons.length >= 8;
    }
    pickSel.addEventListener("change", function () { if (pickSel.value && addons.length < 8) { addons.push(pickSel.value); paintAddons(); dirty(); } });
    paintAddons();

    function collect() {
      return { name: name.value, cat: cat.value, spec: spec.value, desc: desc.value, rate: rate.value, status: status.value, booked: booked.checked, until: until.value, hidden: hidden.checked,
        photos: photos.get(), includes: includes.value.split("\n"), specs: specs.get(), addons: addons.slice() };
    }
    function save(btn, publishAfter) {
      err.textContent = ""; showFieldErrors(form, {});
      busy(btn, true, "Saving…");
      return api("rental.save", g ? { key: g.key, base: g.updatedAt, item: collect() } : { item: collect() }).then(function (j) {
        if (!j.ok) {
          busy(btn, false);
          if (j.fields) { showFieldErrors(form, j.fields); err.textContent = "Please fix the marked fields."; } else err.textContent = j.message || "Could not save.";
          if (j.error === "stale") viewReloadRental(host);
          return;
        }
        S.dirty = false; toast("Saved", "ok");
        if (g) RT.gear[RT.gear.indexOf(g)] = j.item; else RT.gear.push(j.item);
        var done = function () { busy(btn, false); refreshPublish(); paintCats(); paintList(); openItem(j.item.key, true); };
        if (publishAfter) api("publish").then(function (pj) { if (pj.ok) { S.publish = pj.publish; toast("Publishing started. It will be live in about a minute.", "ok"); } else toast(pj.message || "Saved, but could not start publishing.", "warn"); done(); });
        else done();
      });
    }
    var saveBtn = h("button", { class: "btn", type: "button", text: "Save", onclick: function () { save(saveBtn, false); } });
    var pubBtn = h("button", { class: "btn primary", type: "button", text: "Save & publish to site", onclick: function () { save(pubBtn, true); }, disabled: !S.config.publish, title: S.config.publish ? "" : "Publishing is not connected yet (see README-SETUP)" });
    var dupBtn = isNew ? null : h("button", { class: "btn", type: "button", text: "Duplicate", onclick: function () {
      if (S.dirty && !window.confirm("Duplicate the version you see now? The unsaved changes are kept in the copy.")) return;
      var c = collect(); c.name = (c.name || "Item") + " (copy)"; c.addons = [];
      c.photos = photos.vals().filter(Boolean);
      c.specs = c.specs.map(function (s) { return { k: s.k, v: s.v }; });
      RT.sel = "new"; clear(edHost); buildItem(null, c); S.dirty = true; markSel();
    } });
    var delBtn = (isNew || S.user.role !== "owner") ? null : h("button", { class: "btn danger", type: "button", text: "Delete", onclick: function () {
      confirmBox({ title: "Delete “" + g.name + "”?", body: "It is removed from this list and from every “Pairs well with”. (To keep it but take it off the website, use the Show switch instead.)", ok: "Delete", danger: true }).then(function (y) {
        if (!y) return;
        api("rental.delete", { key: g.key }).then(function (j) {
          if (!j.ok) { toast(j.message || "Could not delete.", "bad"); return; }
          RT.gear = RT.gear.filter(function (x) { return x !== g; }); RT.gear.forEach(function (x) { x.addons = x.addons.filter(function (a) { return a !== g.id; }); });
          S.dirty = false; RT.sel = null; shell.classList.remove("editing"); clear(edHost); toast("Deleted. Publish to apply it.", "ok"); refreshPublish(); paintCats(); paintList();
        });
      });
    } });
    var bar = h("div", { class: "savebar" }, h("button", { class: "btn back", type: "button", onclick: closeItem }, aic("left", 16), "All items"), h("span", { class: "grow" }), err, delBtn, dupBtn, saveBtn, pubBtn);

    form.appendChild(h("h2", { class: "redh", text: isNew ? "New item" : d.name || "Item" }));
    form.appendChild(catList); form.appendChild(stList);
    var catField = field("Category", cat, "Tap one of yours, or type a new name to make a new category.", "cat");
    var chips = h("div", { class: "catchips", role: "group", "aria-label": "Your categories" });
    var markChips = function () { [].forEach.call(chips.querySelectorAll("button[data-cat]"), function (b) { b.classList.toggle("on", b.getAttribute("data-cat").toLowerCase() === cat.value.trim().toLowerCase()); }); };
    rtCats().forEach(function (c) {
      chips.appendChild(h("button", { class: "cchip", type: "button", "data-cat": c, text: c, onclick: function () { cat.value = c; cat.dispatchEvent(new Event("input", { bubbles: true })); markChips(); } }));
    });
    chips.appendChild(h("button", { class: "cchip new", type: "button", onclick: function () { cat.value = ""; cat.dispatchEvent(new Event("input", { bubbles: true })); markChips(); cat.focus(); } }, aic("plus", 12), "New category"));
    cat.addEventListener("input", markChips);
    catField.insertBefore(chips, catField.querySelector(".ferr"));
    markChips();
    form.appendChild(h("div", { class: "cgrid c2" }, field("Name", name, "", "name"), catField));
    form.appendChild(h("div", { class: "cgrid c2" }, field("Short line", spec, "", "spec"), field("Rate (optional)", rate, "Shown in the item window instead of “Rate on request”.", "rate")));
    form.appendChild(field("Description", desc, "", "desc"));
    form.appendChild(h("h4", { class: "sub4", text: "Availability" }));
    form.appendChild(h("div", { class: "cgrid c2" },
      h("div", {}, h("label", { class: "check" }, booked, h("span", {}, h("b", { text: "Booked / out" }), h("small", { text: "Stays visible but cannot be added to a rental list." }))), untilBox),
      h("div", {}, h("label", { class: "check" }, hidden, h("span", {}, h("b", { text: "Hide on the website" }), h("small", { text: "Keeps it here, takes it off the page." }))), field("Label", status, "A tag for you (owned, suggested…). The category panel can hide by label.", "status"))));
    form.appendChild(h("h4", { class: "sub4", text: "Photos" }));
    form.appendChild(box("photos", "", h("div", {}, photos.el, h("div", { class: "pastemany" }, many, h("div", { class: "row" }, manyBtn, manyNote))), "The first photo is the one on the list. Each can be a Google Drive link or any web image address (right-click a picture, “Copy image address”)."));
    form.appendChild(h("h4", { class: "sub4", text: "Details" }));
    form.appendChild(box("includes", "What is included", includes));
    form.appendChild(box("specs", "Specs", specs.el));
    form.appendChild(box("addons", "Pairs well with", h("div", {}, chips, pickSel), "Shown in the item window with an Add button."));
    edHost.appendChild(form);
    edHost.appendChild(bar);
  }

  paintCats(); paintList();
}

// somebody else changed something: reload the whole page from the server
function viewReloadRental() { S.dirty = false; route(); }
