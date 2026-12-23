/* LUMO ADMIN: the "Behind the Lens" page (the crew cards on the website).
   Every card, its photos, software and links are edited here. Pictures and icons are only LINKS (Google Drive or any web address), so nothing heavy is stored.
   The whole page is saved at once. Built only with h(), like the rest of this folder. */

var CREW_MAX = 12;

function viewCrew(host) {
  host.appendChild(h("p", { class: "sub", text: "Loading…" }));
  api("crew.get").then(function (j) {
    clear(host);
    if (!j.ok) { host.appendChild(h("div", { class: "empty" }, h("p", { text: j.message || "Could not load the crew page." }), h("a", { class: "btn", href: "#/projects", text: "Back" }))); return; }
    buildCrew(host, j.crew, j.updatedAt);
  });
}

/* ---- small building blocks ------------------------------------------------------------------------------------------------ */

/* the logo of a software or link: paste a Drive link, a web image address ("Copy image address") or an embed snippet. Empty = the automatic icon; the switch turns the icon off */
function iconField(cur, tok, onChange) {
  var none = cur === "none";
  var pick = drivePick({ label: "Logo", kind: "image", aspect: "logo", web: true, mini: true, value: cur && cur !== "none" ? { id: cur, tok: tok || "" } : null,
    placeholder: "Paste a Drive link, image address or embed code", onChange: function () { onChange(); } });
  var off = h("input", { type: "checkbox", "aria-label": "No icon" });
  off.checked = none;
  var sw = h("label", { class: "noico" }, off, h("span", { text: "No icon" }));
  var el = h("div", { class: "icf" }, pick.el, sw);
  var sync = function () { el.classList.toggle("off", off.checked); pick.input.disabled = off.checked; };
  off.addEventListener("change", function () { sync(); onChange(); });
  sync();
  return { el: el, get: function () { return off.checked ? "none" : pick.get(); } };
}

/* a list of rows the person can add to, remove from and put in order.  o: { items, max, addLabel, make(item) -> { el, get() }, onChange } */
function rowsEditor(o) {
  var rows = [], list = h("div", { class: "rows" });
  var add = h("button", { class: "btn sm", type: "button", onclick: function () { if (rows.length >= o.max) return; var r = wrap({}); rows.push(r); paint(); justAdded(r.box); o.onChange(); var i = r.el.querySelector("input"); if (i) i.focus(); } }, aic("plus", 16), o.addLabel.replace(/^\+\s*/, ""));
  function wrap(it) {
    var r = o.make(it);
    r.up = h("button", { class: "btn sm", type: "button", "aria-label": "Move up", onclick: function () { var i = rows.indexOf(r); if (i > 0) { rows.splice(i, 1); rows.splice(i - 1, 0, r); flip(list, paint); o.onChange(); } } }, aic("up"));
    r.down = h("button", { class: "btn sm", type: "button", "aria-label": "Move down", onclick: function () { var i = rows.indexOf(r); if (i < rows.length - 1) { rows.splice(i, 1); rows.splice(i + 1, 0, r); flip(list, paint); o.onChange(); } } }, aic("down"));
    r.rm = h("button", { class: "btn sm danger", type: "button", "aria-label": "Remove", onclick: function () { rows.splice(rows.indexOf(r), 1); o.onChange(); leave(r.box, paint); } }, aic("x"));
    r.box = h("div", { class: "rrow" }, r.el, h("div", { class: "rbt" }, r.up, r.down, r.rm));
    return r;
  }
  function paint() {
    clear(list);
    rows.forEach(function (r, i) { r.up.disabled = i === 0; r.down.disabled = i === rows.length - 1; list.appendChild(r.box); });
    add.disabled = rows.length >= o.max;
  }
  (o.items || []).forEach(function (it) { rows.push(wrap(it)); });
  paint();
  return { el: h("div", { class: "reditor" }, list, h("div", { class: "row" }, add, h("small", { class: "hint", text: "Up to " + o.max + "." }))), get: function () { return rows.map(function (r) { return r.get(); }); },
    count: function () { return rows.length; },
    vals: function () { return rows.map(function (r) { return r.val ? r.val() : null; }); },
    push: function (it) { if (rows.length >= o.max) return false; var r = wrap(it); rows.push(r); paint(); justAdded(r.box); o.onChange(); return true; } };
}

/* label + value rows (quick facts, specs) */
function pairsEditor(items, o) {
  return rowsEditor({ items: items, max: o.max, addLabel: o.addLabel, onChange: o.onChange, make: function (it) {
    var k = h("input", { type: "text", maxlength: String(o.kMax), value: it.k || "", placeholder: o.kPh, "aria-label": o.kPh }), v = h("input", { type: "text", maxlength: String(o.vMax), value: it.v || "", placeholder: o.vPh, "aria-label": o.vPh });
    k.addEventListener("input", o.onChange); v.addEventListener("input", o.onChange);
    return { el: h("div", { class: "pair" }, k, v), get: function () { return { k: k.value, v: v.value }; } };
  } });
}

function numField(label, value, o, onChange) {
  var input = h("input", { type: "number", step: String(o.step || 1), min: String(o.min), max: String(o.max), value: String(value), "aria-label": label });
  input.addEventListener("input", onChange);
  return { input: input, el: h("label", { class: "numf" }, h("span", { class: "lbl", text: label }), input) };
}

/* ---- one crew card --------------------------------------------------------------------------------------------------------- */
function crewMember(m, dirty) {
  var c = { shut: false, fields: [] };
  var reg = function (name, label, input, hint) { var f = field(label, input, hint, ""); c.fields.push({ el: f, name: name }); return f; };
  // like reg(), for a block that is not one input (a picture box, a list of rows): a plain div, not a label
  var regBox = function (name, label, node, hint) { var f = h("div", { class: "field", "data-field": "" }, label ? h("span", { class: "lbl", text: label }) : null, node, hint ? h("small", { class: "hint", text: hint }) : null, h("small", { class: "ferr", role: "alert" })); c.fields.push({ el: f, name: name }); return f; };
  var on = function (el) { el.addEventListener("input", function () { dirty(); head(); }); return el; };

  c.name = on(h("input", { type: "text", maxlength: "40", value: m.name || "", placeholder: "Name" }));
  c.nick = on(h("input", { type: "text", maxlength: "30", value: m.nick || "", placeholder: "optional" }));
  c.role = on(h("input", { type: "text", maxlength: "90", value: m.role || "", placeholder: "e.g. Director · Cinematography" }));
  c.cam = on(h("input", { type: "text", maxlength: "20", value: m.cam || "", placeholder: "Cam A" }));
  c.quote = on(h("input", { type: "text", maxlength: "220", value: m.quote || "", placeholder: "One line that sounds like them" }));
  c.about = on(h("textarea", { rows: "4", maxlength: "1200", placeholder: "A short story about them" }));
  c.about.value = m.about || "";
  c.email = on(h("input", { type: "email", maxlength: "254", value: m.email || "", placeholder: "optional" }));
  c.phone = on(h("input", { type: "text", maxlength: "30", value: m.phone || "", placeholder: "optional (gives a Viber button)" }));
  c.hidden = h("input", { type: "checkbox", checked: !!m.hidden });
  c.hidden.addEventListener("change", function () { dirty(); head(); });

  c.png = drivePick({ label: "Cut-out photo", kind: "image", aspect: "logo", web: true, value: m.png ? { id: m.png, tok: m.pngTok } : null, placeholder: "Drive link or web address of the cut-out (PNG, transparent background)", onChange: function () { dirty(); prev(); } });
  c.back = drivePick({ label: "Backdrop photo", kind: "image", aspect: "logo", web: true, value: m.back ? { id: m.back, tok: m.backTok } : null, placeholder: "Drive link or web address of a backdrop (optional)", onChange: function () { dirty(); prev(); } });
  var place = function (label, v, o) { var n = numField(label, v, o, function () { dirty(); prev(); }); return n; };
  c.size = place("Size (%)", m.size == null ? 100 : m.size, { min: 30, max: 220, step: 1 });
  c.rot = place("Tilt (°)", m.rot || 0, { min: -20, max: 20, step: 0.5 });
  c.x = place("Left / right (%)", m.x || 0, { min: -60, max: 60, step: 1 });
  c.y = place("Up / down (%)", m.y || 0, { min: -60, max: 60, step: 1 });

  // a little preview of the photo frame (works for Drive pictures; a picture from the web shows on the real website)
  var pBack = h("img", { class: "cback", alt: "", draggable: "false" }), pFig = h("img", { class: "cfig", alt: "", draggable: "false" });
  var pFrame = h("div", { class: "cprev", "aria-hidden": "true" }, pBack, pFig);
  var pNote = h("small", { class: "hint" });
  function prev() {
    var pc = c.png.cur(), bc = c.back.cur();
    var ft = pc && pc.tok, bt = bc && bc.tok;
    pBack.hidden = !bt; if (bt) pBack.src = previewSrc(bt, 480); else pBack.removeAttribute("src");
    pFig.hidden = !ft; if (ft) pFig.src = "/m/" + encodeURIComponent(ft) + "?w=960";
    var num = function (n, d) { var v = parseFloat(n.input.value); return isFinite(v) ? v : d; };
    pFig.style.setProperty("--sz", String(num(c.size, 100) / 100));
    pFig.style.setProperty("--rot", num(c.rot, 0) + "deg");
    pFig.style.setProperty("--dx", num(c.x, 0) + "%");
    pFig.style.setProperty("--dy", num(c.y, 0) + "%");
    var web = (pc && !pc.tok && pc.id) || (bc && !bc.tok && bc.id);
    pNote.textContent = web ? "A picture from the web is not drawn here; it shows on the real website." : (!ft ? "Add the cut-out photo to see how it sits." : "Roughly how the photo sits in its frame on the website.");
  }

  c.facts = pairsEditor(m.facts || [], { max: 6, addLabel: "+ Add a fact", kPh: "Label (Favorite shot)", vPh: "Answer", kMax: 40, vMax: 120, onChange: dirty });
  c.skills = on(h("input", { type: "text", maxlength: "400", value: (m.skills || []).join(", "), placeholder: "Direction, Cinematography, Color grading" }));
  c.software = rowsEditor({ items: m.software || [], max: 12, addLabel: "+ Add software", onChange: dirty, make: function (it) {
    var n = h("input", { type: "text", maxlength: "40", value: it.name || "", placeholder: "Program (Premiere Pro)", "aria-label": "Software name" });
    n.addEventListener("input", dirty);
    var ic = iconField(it.icon || "", it.tok, dirty);
    return { el: h("div", { class: "pair swr" }, n, ic.el), get: function () { return { name: n.value, icon: ic.get() }; } };
  } });
  c.links = rowsEditor({ items: m.links || [], max: 8, addLabel: "+ Add a link", onChange: dirty, make: function (it) {
    var l = h("input", { type: "text", maxlength: "30", value: it.label || "", placeholder: "Name (Instagram)", "aria-label": "Link name" });
    var u = h("input", { type: "text", maxlength: "500", value: it.url || "", placeholder: "https://…", "aria-label": "Link address" });
    l.addEventListener("input", dirty); u.addEventListener("input", dirty);
    var ic = iconField(it.icon || "", it.tok, dirty);
    return { el: h("div", { class: "pair lk" }, l, u, ic.el), get: function () { return { label: l.value, url: u.value, icon: ic.get() }; } };
  } });

  /* header: a small summary that stays visible when the card is closed */
  c.hName = h("b", { class: "fh" }); c.hRole = h("span", { class: "fmname" }); c.hFlag = h("span", { class: "fmf" });
  c.up = h("button", { class: "btn sm", type: "button", "aria-label": "Move this card earlier" }, aic("up"));
  c.down = h("button", { class: "btn sm", type: "button", "aria-label": "Move this card later" }, aic("down"));
  c.tog = h("button", { class: "btn sm", type: "button" });
  c.rm = h("button", { class: "btn sm danger", type: "button", text: "Remove" });
  function head() {
    c.hName.textContent = c.name.value.trim() || "New crew card";
    c.hRole.textContent = c.role.value.trim();
    c.hFlag.textContent = c.hidden.checked ? "Hidden on the website" : "";
  }

  c.body = h("div", { class: "fbody cbody" },
    h("div", { class: "cgrid" },
      reg("name", "Name", c.name), reg("nick", "Nickname", c.nick), reg("role", "Role", c.role), reg("cam", "Camera tag", c.cam, "The little tag on the photo.")),
    reg("quote", "Quote", c.quote),
    reg("about", "About", c.about),
    h("h4", { class: "sub4", text: "Photos" }),
    h("div", { class: "cphotos" },
      h("div", { class: "cpick" },
        regBox("png", "Cut-out photo", c.png.el, "A PNG with a see-through background looks best."),
        regBox("back", "Backdrop photo", c.back.el, "Optional. Shown faded behind the cut-out.")),
      h("div", { class: "cplace" },
        h("div", { class: "cnums" }, c.size.el, c.rot.el, c.x.el, c.y.el),
        h("div", { class: "cpv" }, pFrame, pNote))),
    h("h4", { class: "sub4", text: "Quick facts" }), regBox("facts", "", c.facts.el),
    h("h4", { class: "sub4", text: "Skills" }), reg("skills", "", c.skills, "Separate with commas. Up to 10."),
    h("h4", { class: "sub4", text: "Software" }), regBox("software", "", c.software.el, "Logo: leave it empty for the automatic icon, or paste a Drive link, an image address (right-click the logo, Copy image address) or the embed code. Switch on No icon to show none."),
    h("h4", { class: "sub4", text: "Links" }), regBox("links", "", c.links.el, "A link with no address is ignored. The icon works the same way as for software."),
    h("h4", { class: "sub4", text: "Contact" }),
    h("div", { class: "cgrid c2" }, reg("email", "Email", c.email), reg("phone", "Phone", c.phone)),
    h("label", { class: "check" }, c.hidden, h("span", {}, h("b", { text: "Hide this card on the website" }), h("small", { text: "Keeps everything here, but it will not show after you publish." }))));
  c.el = h("div", { class: "fitem crewitem" },
    h("div", { class: "fhead" }, h("span", { class: "fmt" }, c.hName, c.hRole), c.hFlag, h("span", { class: "grow" }), c.up, c.down, c.tog, c.rm), collapsible(c.body));

  c.index = function (i) {
    c.fields.forEach(function (f) { f.el.setAttribute("data-field", f.name ? "m" + i + "." + f.name : ""); });
    c.hName.dataset.n = String(i + 1);
  };
  c.paintShut = function () { c.el.classList.toggle("shut", c.shut); c.tog.textContent = c.shut ? "Edit" : "Close"; c.tog.setAttribute("aria-expanded", c.shut ? "false" : "true"); };
  c.tog.addEventListener("click", function () { c.shut = !c.shut; c.paintShut(); });
  c.get = function () {
    return {
      name: c.name.value, nick: c.nick.value, role: c.role.value, cam: c.cam.value, quote: c.quote.value, about: c.about.value,
      rot: c.rot.input.value, size: c.size.input.value, x: c.x.input.value, y: c.y.input.value,
      png: c.png.get(), back: c.back.get(), facts: c.facts.get(), skills: c.skills.value, software: c.software.get(), links: c.links.get(),
      email: c.email.value, phone: c.phone.value, hidden: c.hidden.checked,
    };
  };
  head(); prev();
  return c;
}

/* ---- the page ------------------------------------------------------------------------------------------------------------- */
function buildCrew(host, crew, base) {
  S.dirty = false;
  var cards = [];
  var dirty = function () { S.dirty = true; saveBar.classList.add("dirty"); };
  var list = h("div", { class: "clist" });
  var err = h("p", { class: "err", role: "alert" });
  var form = h("form", { class: "pform", novalidate: true, onsubmit: function (e) { e.preventDefault(); } });

  var group = drivePick({ label: "Group photo", kind: "image", aspect: "wide", web: true, value: crew && crew.groupPhoto ? { id: crew.groupPhoto, tok: crew.groupTok } : null, placeholder: "Drive link or web address of the whole-team photo (optional)", onChange: dirty });
  var groupField = field("Group photo", group.el, "Shown under the crew cards, if you add one.", "groupPhoto");

  var addBtn = h("button", { class: "btn", type: "button", text: "Add a crew card", onclick: function () {
    if (cards.length >= CREW_MAX) { toast("That is the most the page can hold (" + CREW_MAX + ").", "warn"); return; }
    cards.forEach(function (x) { x.shut = true; });
    var c = crewMember({ cam: "Cam " + String.fromCharCode(65 + (cards.length % 26)), size: 100 }, dirty); wire(c); c.shut = false; cards.push(c); paint(); justAdded(c.el); dirty(); c.name.focus();
  } });
  function wire(c) {
    c.up.addEventListener("click", function () { var i = cards.indexOf(c); if (i > 0) { cards.splice(i, 1); cards.splice(i - 1, 0, c); flip(list, paint); dirty(); } });
    c.down.addEventListener("click", function () { var i = cards.indexOf(c); if (i < cards.length - 1) { cards.splice(i, 1); cards.splice(i + 1, 0, c); flip(list, paint); dirty(); } });
    c.rm.addEventListener("click", function () {
      confirmBox({ title: "Remove this crew card?", body: "It disappears from the website after you save and publish. (Tick “Hide” instead if you only want to take it off the page for a while.)", ok: "Remove", danger: true }).then(function (y) { if (y) { cards.splice(cards.indexOf(c), 1); paint(); dirty(); } });
    });
  }
  function paint() {
    clear(list);
    cards.forEach(function (c, i) { c.index(i); c.up.disabled = i === 0; c.down.disabled = i === cards.length - 1; c.paintShut(); list.appendChild(c.el); });
    if (!cards.length) list.appendChild(h("div", { class: "empty" }, h("p", { text: "No crew cards yet. The Behind the Lens page stays empty on the website until you add one." })));
    addBtn.disabled = cards.length >= CREW_MAX;
  }

  function save(btn, publishAfter) {
    err.textContent = ""; showFieldErrors(form, {});
    busy(btn, true, "Saving…");
    return api("crew.save", { base: base, crew: { members: cards.map(function (c) { return c.get(); }), groupPhoto: group.get() } }).then(function (j) {
      if (!j.ok) {
        busy(btn, false);
        if (j.fields) {
          // open the cards that have a problem, then mark the fields
          Object.keys(j.fields).forEach(function (k) { var m = /^m(\d+)\./.exec(k); if (m && cards[+m[1]]) { cards[+m[1]].shut = false; cards[+m[1]].paintShut(); } });
          showFieldErrors(form, j.fields); err.textContent = "Please fix the marked fields.";
        } else err.textContent = j.message || "Could not save.";
        return;
      }
      S.dirty = false; toast("Saved", "ok");
      var done = function () { busy(btn, false); refreshPublish(); route(); };
      if (publishAfter) api("publish").then(function (pj) { if (pj.ok) { S.publish = pj.publish; toast("Publishing started. It will be live in about a minute.", "ok"); } else toast(pj.message || "Saved, but could not start publishing.", "warn"); done(); });
      else done();
    });
  }
  var saveBtn = h("button", { class: "btn", type: "button", text: "Save", onclick: function () { save(saveBtn, false); } });
  var pubBtn = h("button", { class: "btn primary", type: "button", text: "Save & publish to site", onclick: function () { save(pubBtn, true); }, disabled: !S.config.publish, title: S.config.publish ? "" : "Publishing is not connected yet (see README-SETUP)" });
  var saveBar = h("div", { class: "savebar" }, h("span", { class: "grow" }), err, saveBtn, pubBtn);

  host.appendChild(h("div", { class: "head" }, h("div", {}, h("h1", { text: "Behind the Lens" }), h("p", { class: "sub", text: "The crew cards on the website: photos, words, software and links. Use the arrows to set the order." }))));

  if (!crew) {
    // the first build after this update copies team.js into the admin; until then there is nothing to edit
    host.appendChild(h("section", { class: "card" }, h("h3", { text: "Not copied into the admin yet" }),
      h("p", { class: "hint", text: "The crew you wrote in src/content/team.js is copied here automatically the next time the site is built. Press Publish once (top right), wait a minute, then reload this page. Or start from an empty page now and add the cards by hand." }),
      h("button", { class: "btn", type: "button", text: "Start with an empty page", onclick: function () { clear(host); buildCrew(host, { members: [], groupPhoto: "", groupTok: "" }, base); dirty(); } })));
    return;
  }
  crew.members.forEach(function (m) { var c = crewMember(m, dirty); wire(c); c.shut = crew.members.length > 1; cards.push(c); });
  paint();

  host.appendChild(h("section", { class: "card" }, h("h3", { text: "About pictures and icons" }),
    h("p", { class: "hint", text: "Nothing is uploaded here, only links, so the database stays tiny. A picture can be a Google Drive link (shared as “Anyone with the link: Viewer”) or any picture on the web: right-click it and choose “Copy image address”. A Drive picture is kept even if you move the file; a picture from another website disappears if that website removes it." })));
  form.appendChild(list);
  form.appendChild(h("div", { class: "row" }, withPlus(addBtn), h("small", { class: "hint", text: "Up to " + CREW_MAX + " cards." })));
  form.appendChild(h("section", { class: "card" }, h("h3", { text: "Group photo" }), groupField));
  host.appendChild(form);
  host.appendChild(saveBar);
}
