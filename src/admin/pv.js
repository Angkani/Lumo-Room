/* LUMO ADMIN: the gallery preview frame (served at /pv).
   Why this is its own page: the admin page is locked so it can never show another website inside itself.
   This small page is the only place that may, it holds no session, no data and no admin code, and it only
   accepts an https address that belongs to a DIFFERENT website than this one.
   #<address>      shows that website (a gallery)
   #img=<address>  shows one picture from the web (a brand logo), so the admin page never has to load pictures from other websites. */
"use strict";
(function () {
  var msg = document.getElementById("msg");
  function say(t) { msg.textContent = t; msg.hidden = false; }
  var raw = "", pic = false;
  try { raw = decodeURIComponent(location.hash.slice(1)); } catch (e) { raw = ""; }
  if (raw.slice(0, 4) === "img=") { pic = true; raw = raw.slice(4); document.documentElement.className = "pic"; }
  var u = null;
  try { u = new URL(raw); } catch (e) { u = null; }
  if (!u || u.protocol !== "https:" || u.username || u.password || u.hostname.indexOf(".") < 0) { say(pic ? "" : "Add the “Link to the full gallery” to this project to preview it here."); return; }
  // never frame our own website (it would share this page's storage), only somebody else's
  if (u.origin === location.origin) { say("This link points back to this website, so it is not previewed here."); return; }
  if (pic) {
    var im = document.createElement("img");
    im.setAttribute("referrerpolicy", "no-referrer"); im.setAttribute("alt", "");
    im.addEventListener("load", function () { msg.hidden = true; });
    im.addEventListener("error", function () { say("This picture did not load. Check the address."); });
    im.src = u.href; document.body.appendChild(im);
    return;
  }
  var f = document.createElement("iframe");
  f.setAttribute("title", "Gallery preview");
  f.setAttribute("referrerpolicy", "no-referrer");
  // allow-same-origin is safe here ONLY because the framed website is a different origin (checked above)
  f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms");
  f.setAttribute("allow", "fullscreen");
  f.addEventListener("load", function () { msg.hidden = true; });
  f.src = u.href;
  document.body.appendChild(f);
})();
