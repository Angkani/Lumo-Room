/* LUMO ADMIN: a box for ONE Google Drive file (a film, a thumbnail photo or a logo).
   Paste a link or an ID; the box checks it with the server and shows a picture so the team can see it is the right file.
   Built only with h() like everything else in this folder. */

/* o: { label, kind: "video" | "image", value: {id, tok} | null, onChange(), placeholder, hint, aspect: "wide" | "logo" } */
function drivePick(o) {
  var kind = o.kind || "image";
  var cur = o.value && o.value.id ? { id: o.value.id, tok: o.value.tok || "" } : null;
  var input = h("input", { type: "text", maxlength: "600", autocomplete: "off", spellcheck: "false", placeholder: o.placeholder || "Paste a Google Drive link or ID", "aria-label": o.label });
  var note = h("small", { class: "hint", role: "status" });
  var img = h("img", { alt: "", loading: "lazy" });
  var empty = h("span", { class: "noimg", text: kind === "video" ? "No film yet" : "No picture yet" });
  var box = h("div", { class: "dpv " + (o.aspect || "wide") + (kind === "video" ? " vid" : "") }, img, empty);
  var removeBtn = h("button", { class: "btn sm", type: "button", text: "Remove", onclick: function () { cur = null; input.value = ""; paint(); changed(); } });
  var root = h("div", { class: "dpick" }, box, h("div", { class: "dpb" }, input, h("div", { class: "row" }, removeBtn, note)));

  img.addEventListener("error", function () {
    box.classList.add("bad"); note.dataset.pv = "1";
    note.textContent = kind === "video"
      ? "No preview yet. That is normal for a file just uploaded (Drive is still processing it). Check that sharing is “Anyone with the link: Viewer”."
      : "This picture will not load. In Google Drive set sharing to “Anyone with the link: Viewer”.";
  });
  img.addEventListener("load", function () { box.classList.remove("bad"); if (note.dataset.pv) { note.textContent = ""; note.dataset.pv = ""; } });

  function paint() {
    box.classList.remove("bad");
    var has = !!(cur && cur.tok);
    img.hidden = !has; empty.hidden = has;
    removeBtn.hidden = !cur;
    if (has) img.src = previewSrc(cur.tok, o.aspect === "logo" ? 320 : 640); else img.removeAttribute("src");
    input.placeholder = cur ? "Replace: paste a new link" : (o.placeholder || "Paste a Google Drive link or ID");
  }
  function changed() { if (o.onChange) o.onChange(cur); }

  function resolve() {
    var text = input.value.trim();
    if (!text) return;
    note.textContent = "Checking the link…"; note.dataset.pv = "";
    api("photos.resolve", { text: text }).then(function (j) {
      if (input.value.trim() !== text) return; // they kept typing
      if (!j.ok) { note.textContent = j.message || "Could not read that link."; return; }
      if (j.folders && j.folders.length) { note.textContent = "That is a folder link. Open the folder in Drive and copy the link of the one file."; return; }
      if (!j.files.length) { note.textContent = "That does not look like a Google Drive link. Links from YouTube and other sites are not supported."; return; }
      if (j.files.length > 1) { note.textContent = "Paste one link only."; return; }
      cur = { id: j.files[0].id, tok: j.files[0].tok };
      input.value = ""; note.textContent = ""; paint(); changed();
    });
  }
  input.addEventListener("change", resolve);
  input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); resolve(); } });
  input.addEventListener("input", function () { if (o.onChange) o.onChange(cur, true); });
  paint();

  return {
    el: root, input: input,
    /* what to send to the server: a checked file, or the raw text if they pasted something and have not left the box yet (the server checks it again) */
    get: function () { var t = input.value.trim(); return t || (cur ? cur.id : ""); },
    cur: function () { return cur; },
    set: function (v) { cur = v && v.id ? { id: v.id, tok: v.tok || "" } : null; input.value = ""; note.textContent = ""; paint(); },
  };
}

/* the clickable photo tiles of the project, used to choose a film thumbnail */
function photoChoice(F, current, onPick) {
  var grid = h("div", { class: "pchoose" });
  function paint(sel) {
    clear(grid);
    if (!F.photos.length) { grid.appendChild(h("small", { class: "hint", text: "Add photos to this project first, then pick one here." })); return; }
    F.photos.slice(0, 60).forEach(function (ph) {
      if (!ph.tok) return;
      var on = ph.id === sel;
      grid.appendChild(h("button", { type: "button", class: "pc" + (on ? " on" : ""), "aria-pressed": on ? "true" : "false", "aria-label": "Use this photo", onclick: function () { onPick(ph); paint(ph.id); } },
        h("img", { src: previewSrc(ph.tok, 200), alt: "", loading: "lazy", draggable: "false" })));
    });
  }
  paint(current);
  return { el: grid, paint: paint };
}
