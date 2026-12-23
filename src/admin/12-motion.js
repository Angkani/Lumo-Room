/* LUMO ADMIN: motion.
   One easing and a few durations everywhere (see "MOTION" in admin.css). Everything here only changes classes and CSSOM styles (never a style attribute
   in the page, never an HTML string), so the strict page policy still holds. People who ask their system for less motion get none of it. */

var REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

/* ---- a sliding "thumb" behind the chosen button of a segmented control or a row of tabs ------------------------------------------------ */
function placeThumb(group) {
  var btn = group.querySelector(".sg.on, .sg[aria-pressed=\"true\"], .tab.on");
  var th = group._thumb;
  if (!th) th = group._thumb = h("span", { class: "thumb", "aria-hidden": "true" });
  if (th.parentNode !== group) { group.insertBefore(th, group.firstChild); th._placed = false; }   // a page that rebuilds its buttons (clear + add) takes the thumb out with them
  var ok = !!(btn && btn.offsetWidth);
  // while the control cannot be measured (hidden, nothing chosen) the chosen button keeps its own dark fill, so it is never invisible
  if (group.classList.contains("slides") !== ok) group.classList.toggle("slides", ok);
  if (!ok) { th.style.opacity = "0"; th._placed = false; return; }
  var first = !th._placed;
  if (first) th.style.transition = "none";
  th.style.opacity = "1";
  th.style.width = btn.offsetWidth + "px"; th.style.height = btn.offsetHeight + "px";
  th.style.transform = "translate(" + btn.offsetLeft + "px," + btn.offsetTop + "px)";
  if (first) { th._placed = true; void th.offsetWidth; th.style.transition = ""; }
}
var thumbQueue = null;
function queueThumbs(set) {
  set.forEach(function (g) { thumbQueue = thumbQueue || new Set(); thumbQueue.add(g); });
  if (thumbQueue && !thumbQueue._raf) thumbQueue._raf = requestAnimationFrame(function () {
    var q = thumbQueue; thumbQueue = null;
    q.forEach(function (g) { if (g.isConnected) placeThumb(g); });
  });
}
function groupsIn(node) {
  var out = [];
  if (node.nodeType !== 1) return out;
  if (node.matches(".seg,.tabs")) out.push(node);
  [].forEach.call(node.querySelectorAll(".seg,.tabs"), function (g) { out.push(g); });
  return out;
}
(function () {
  if (!window.MutationObserver) return;
  new MutationObserver(function (list) {
    var set = new Set();
    list.forEach(function (m) {
      if (m.type === "childList") {
        [].forEach.call(m.addedNodes, function (n) { groupsIn(n).forEach(function (g) { set.add(g); }); });
        if (m.target.nodeType === 1 && m.target.closest) { var tg = m.target.closest(".seg,.tabs"); if (tg) set.add(tg); }   // the group itself or one of its buttons got new content
      } else if (m.type === "characterData") {
        var pe = m.target.parentElement, pg = pe && pe.closest(".seg,.tabs"); if (pg) set.add(pg);   // a button's words changed (a count), so its width did
      } else if (m.attributeName === "hidden") groupsIn(m.target).forEach(function (g) { set.add(g); });
      else { var g = m.target.closest && m.target.closest(".seg,.tabs"); if (g) set.add(g); }
    });
    if (set.size) queueThumbs(set);
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "aria-pressed", "hidden"] });
  window.addEventListener("resize", function () { queueThumbs(new Set([].slice.call(document.querySelectorAll(".seg.slides,.tabs.slides")))); });
})();

/* ---- the gold marker in the side menu glides to the page you are on --------------------------------------------------------------------- */
function moveNavMarker() {
  var nav = document.querySelector(".nav");
  if (!nav) return;
  var on = nav.querySelector("a.on"), m = nav._marker;
  if (!m) { m = nav._marker = h("span", { class: "navind", "aria-hidden": "true" }); nav.insertBefore(m, nav.firstChild); }
  if (!on || !on.offsetHeight) { m.style.opacity = "0"; nav.classList.remove("ind"); return; }
  var first = !m._placed;
  if (first) m.style.transition = "none";
  nav.classList.add("ind");
  m.style.opacity = "1"; m.style.width = on.offsetWidth + "px"; m.style.height = on.offsetHeight + "px";
  m.style.transform = "translate(" + on.offsetLeft + "px," + on.offsetTop + "px)";
  if (first) { m._placed = true; void m.offsetWidth; m.style.transition = ""; }
}
window.addEventListener("resize", function () { moveNavMarker(); });

/* ---- first screen: the page's blocks rise in one after another (only when the page changes, not when the same page refreshes after a save) -- */
function stagger(page) {
  if (REDUCED) return;
  var kids = page.children;
  for (var i = 0; i < kids.length && i < 9; i++) kids[i].style.setProperty("--i", String(i));
  page.classList.add("enter");
}

/* ---- a list that moves smoothly when its items change places ---------------------------------------------------------------------------- */
/* flip(box, change): remembers where each child is, lets change() rebuild the list (it must reuse the same child elements), then slides every child from its old place to the new one */
function flip(box, change) {
  if (REDUCED || !box) { change(); return; }
  var before = new Map();
  [].forEach.call(box.children, function (k) { before.set(k, k.getBoundingClientRect()); });
  change();
  [].forEach.call(box.children, function (k) {
    var f = before.get(k);
    if (!f) return;
    var l = k.getBoundingClientRect(), dx = f.left - l.left, dy = f.top - l.top;
    if (!dx && !dy) return;
    k.style.transition = "none"; k.style.transform = "translate(" + dx + "px," + dy + "px)";
    void k.offsetWidth;
    k.style.transition = "transform .5s var(--ease)"; k.style.transform = "";
    var done = function () { k.style.transition = ""; k.removeEventListener("transitionend", done); };
    k.addEventListener("transitionend", done);
    setTimeout(done, 650);
  });
}

/* a block that opens and closes by growing and shrinking (the body must already be inside the wrapper made here) */
function collapsible(body) { return h("div", { class: "fwrap" }, h("div", { class: "finner" }, body)); }

/* a freshly added row or card eases in */
function justAdded(el) {
  if (REDUCED || !el) return;
  el.classList.add("added");
  setTimeout(function () { el.classList.remove("added"); }, 700);
}

/* a row that is removed shrinks away first, then the list is rebuilt */
function leave(el, then) {
  if (REDUCED || !el) { then(); return; }
  el.classList.add("leaving");
  setTimeout(then, 220);
}
