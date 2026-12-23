/* LUMO ADMIN: the Brands page (the rolling logo strip above the website footer).
   The whole list is saved at once. */

function viewBrands(host) {
  host.appendChild(h("p", { class: "sub", text: "Loading…" }));
  api("brands.get").then(function (j) {
    clear(host);
    if (!j.ok) { host.appendChild(h("div", { class: "empty" }, h("p", { text: j.message || "Could not load the brands." }), h("a", { class: "btn", href: "#/projects", text: "Back" }))); return; }
    buildBrands(host, j.brands, j.updatedAt);
  });
}

function buildBrands(host, brands, base) {
  S.dirty = false;
  var rows = [];
  var dirty = function () { S.dirty = true; saveBar.classList.add("dirty"); };
  var list = h("div", { class: "blist" });
  var err = h("p", { class: "err", role: "alert" });
  var form = h("form", { class: "pform", novalidate: true, onsubmit: function (e) { e.preventDefault(); } });
  var addBtn = h("button", { class: "btn", type: "button", text: "Add a brand", onclick: function () {
    if (rows.length >= 40) { toast("That is the most the strip can hold (40).", "warn"); return; }
    var r = makeRow({}); rows.push(r); paint(); dirty(); r.name.focus();
  } });

  function makeRow(b) {
    var r = {};
    r.name = h("input", { type: "text", maxlength: "60", value: b.name || "", placeholder: "Brand name", "aria-label": "Brand name" });
    r.name.addEventListener("input", dirty);
    r.logo = drivePick({ label: "Logo", kind: "image", aspect: "logo", web: true, value: b.logo ? { id: b.logo, tok: b.tok } : null, placeholder: "Paste a Drive link or a web link of the logo", onChange: dirty });
    r.dark = drivePick({ label: "Dark-mode logo", kind: "image", aspect: "logo", web: true, value: b.logoDark ? { id: b.logoDark, tok: b.tokDark } : null, placeholder: "Paste a Drive link or a web link of the light logo", onChange: dirty });
    r.url = h("input", { type: "text", maxlength: "500", value: b.url || "", placeholder: "https://…  (optional, makes the logo a link)", "aria-label": "Brand link" });
    r.url.addEventListener("input", dirty);
    r.num = h("span", { class: "bnum" });
    r.up = h("button", { class: "btn sm", type: "button", "aria-label": "Move earlier", onclick: function () { var i = rows.indexOf(r); if (i > 0) { rows.splice(i, 1); rows.splice(i - 1, 0, r); flip(list, paint); dirty(); } } }, aic("up"));
    r.down = h("button", { class: "btn sm", type: "button", "aria-label": "Move later", onclick: function () { var i = rows.indexOf(r); if (i < rows.length - 1) { rows.splice(i, 1); rows.splice(i + 1, 0, r); flip(list, paint); dirty(); } } }, aic("down"));
    r.rm = h("button", { class: "btn sm danger", type: "button", text: "Remove", onclick: function () { rows.splice(rows.indexOf(r), 1); paint(); dirty(); } });
    r.ferr = h("small", { class: "ferr", role: "alert" });
    r.el = h("div", { class: "field brow", "data-field": "" },
      h("div", { class: "bhead" }, r.num, h("span", { class: "grow" }), r.up, r.down, r.rm),
      h("div", { class: "bgrid" },
        h("div", {}, h("span", { class: "lbl", text: "Logo" }), r.logo.el),
        h("div", {},
          h("label", {}, h("span", { class: "lbl", text: "Name" }), r.name),
          h("label", { class: "bgap" }, h("span", { class: "lbl", text: "Link" }), r.url),
          h("details", { class: "bdark", open: !!b.logoDark }, h("summary", { text: "A different logo for dark mode (optional)" }), r.dark.el, h("small", { class: "hint", text: "Only needed when the logo is dark and would vanish on the dark theme. Use a light-coloured version." })))),
      r.ferr);
    return r;
  }

  function paint() {
    clear(list);
    rows.forEach(function (r, i) {
      r.num.textContent = "Brand " + (i + 1);
      r.el.setAttribute("data-field", "brand" + i);
      r.up.disabled = i === 0; r.down.disabled = i === rows.length - 1;
      list.appendChild(r.el);
    });
    if (!rows.length) list.appendChild(h("div", { class: "empty" }, h("p", { text: "No brands yet. The strip stays hidden on the website until you add one." })));
    addBtn.disabled = rows.length >= 40;
  }
  // the form-level error helper looks for ".ferr" inside ".field": give each row's error the right shape
  function rowErrors(fields) {
    rows.forEach(function (r) { r.el.classList.remove("bad"); r.ferr.textContent = ""; });
    var first = null;
    Object.keys(fields || {}).forEach(function (k) {
      var m = /^brand(\d+)$/.exec(k), r = m ? rows[+m[1]] : null;
      if (r) { r.el.classList.add("bad"); r.ferr.textContent = fields[k]; if (!first) first = r.el; }
    });
    if (first) first.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  function save(btn, publishAfter) {
    err.textContent = ""; rowErrors({});
    // a row left completely empty is ignored; remember the original index so the server's message points at the right row
    var payload = [], map = [];
    rows.forEach(function (r, i) {
      var logo = r.logo.get(), dark = r.dark.get(), name = r.name.value.trim(), url = r.url.value.trim();
      if (!logo && !dark && !name && !url) return;
      payload.push({ name: r.name.value, logo: logo, logoDark: dark, url: r.url.value }); map.push(i);
    });
    busy(btn, true, "Saving…");
    return api("brands.save", { base: base, brands: payload }).then(function (j) {
      if (!j.ok) {
        busy(btn, false);
        if (j.fields) {
          var fixed = {};
          Object.keys(j.fields).forEach(function (k) { var m = /^brand(\d+)$/.exec(k); if (m && map[+m[1]] != null) fixed["brand" + map[+m[1]]] = j.fields[k]; else fixed[k] = j.fields[k]; });
          rowErrors(fixed); err.textContent = "Please fix the marked brands.";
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

  brands.forEach(function (b) { rows.push(makeRow(b)); });
  paint();

  form.appendChild(list);
  form.appendChild(h("div", { class: "row" }, withPlus(addBtn), h("small", { class: "hint", text: "Up to 40." })));
  host.appendChild(h("div", { class: "head" }, h("div", {}, h("h1", { text: "Brands" }), h("p", { class: "sub", text: "The rolling logo strip above the footer: brands you worked with. Use the arrows to set the order." }))));
  host.appendChild(h("section", { class: "card" }, h("h3", { text: "Tips for logos" }),
    h("p", { class: "hint", text: "Use a PNG with a transparent background, wide and simple (about 600 px across). Two ways to add it. From Google Drive: upload it and share it as “Anyone with the link: Viewer”, then paste the link. Or from the web: on any website right-click the logo, choose “Copy image address”, and paste that here. The website shows every logo in one soft colour so they sit together; only the one-colour shape matters." })));
  host.appendChild(form);
  host.appendChild(saveBar);
}
