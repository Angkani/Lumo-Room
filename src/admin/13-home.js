/* LUMO ADMIN: the Home page. Where you land after signing in: what is waiting, what changed lately, what is not set up yet, and a way to start anything. */
function viewHome(host) {
  var first = String(S.user.name || "").split(" ")[0] || "there";
  var hr = new Date().getHours(), greet = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
  host.appendChild(h("div", { class: "head" }, h("div", {},
    h("h1", { text: greet + ", " + first }),
    h("p", { class: "sub", text: new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) + " · here is where the studio stands." }))));
  var main = h("div", { class: "hcol" }), side = h("div", { class: "hcol" });
  host.appendChild(h("div", { class: "homegrid" }, main, side));
  var loading = hcard("Loading…", "", h("p", { class: "sub", text: "Getting the latest from the studio." }));
  main.appendChild(loading);

  // the Publish card also follows the top bar's Publish button (they share S.publish)
  var pubBox = h("div", { class: "hpub" });
  homePubPaint = function () { paintHomePublish(pubBox); };

  api("home.get").then(function (j) {
    clear(main); clear(side);
    if (!j.ok) { main.appendChild(hcard("Home", "", h("p", { class: "err", text: j.message || "Could not load the Home page." }))); return; }
    var c = j.counts, i = 0;
    function put(col, card) { card.style.setProperty("--i", String(i++)); col.appendChild(card); }

    // 1. the website: is everything live?
    var pubCard = hcard("Your website", "", pubBox); pubCard.classList.add("hpubcard");
    homePubPaint();
    put(main, pubCard);

    // 2. what is waiting for someone
    var items = [];
    if (c.projects.draft) items.push(["#/projects", c.projects.draft, c.projects.draft === 1 ? "draft project is not on the website yet" : "draft projects are not on the website yet", j.drafts.map(function (d) { return d.title; }).join(" · ")]);
    if (j.noPhotos.length) items.push([j.noPhotos.length === 1 ? "#/projects/" + j.noPhotos[0].id : "#/projects", j.noPhotos.length, j.noPhotos.length === 1 ? "published project has no photos" : "published projects have no photos", j.noPhotos.map(function (d) { return d.title; }).join(" · ")]);
    if (c.films.draft) items.push(["#/films", c.films.draft, c.films.draft === 1 ? "draft film is not on the website yet" : "draft films are not on the website yet", j.draftFilms.map(function (d) { return d.title; }).join(" · ")]);
    var att = hcard("Needs your attention", items.length ? items.length + (items.length === 1 ? " thing" : " things") : "");
    if (!items.length) att.appendChild(h("p", { class: "hclear", text: "All clear. Nothing is waiting on you." }));
    else items.forEach(function (it) { att.appendChild(h("a", { class: "hrow", href: it[0] }, h("span", { class: "hnum", text: String(it[1]) }), h("span", { class: "hmain" }, h("b", { text: it[2] }), h("small", { text: it[3] })), aic("right", 16))); });
    put(main, att);

    // 3. what changed lately
    var rec = hcard("Recently updated", "Projects", j.recent.length ? null : h("p", { class: "sub", text: "No projects yet. Add the first one." }));
    j.recent.forEach(function (p) {
      rec.appendChild(h("a", { class: "hrow", href: "#/projects/" + p.id }, h("span", { class: "hmain" }, h("b", { text: p.title }), h("small", { text: (p.by ? p.by + " · " : "") + ago(p.at) })), chip(p.status === "published" ? "Published" : p.status === "draft" ? "Draft" : "Archived", p.status), aic("right", 16)));
    });
    put(main, rec);

    // side: set-up steps (only until everything is done)
    var steps = [
      [!!S.config.drive, "Connect Google Drive", S.config.drive ? "" : "Photos and films cannot be previewed yet. An owner adds the Drive key (README-SETUP).", null],
      [!!S.config.publish, "Connect publishing", S.config.publish ? "" : "The Publish button needs the deploy hook (README-SETUP).", null],
      [c.projects.published + c.projects.draft + c.projects.archived > 0, "Add your first project", "", "#/projects/new"],
      [c.gear > 0, "Add your rental gear", "", "#/rental"],
      [!!j.everPublished, "Publish the website", "Edit first, then press Publish.", null],
    ];
    var done = steps.filter(function (s) { return s[0]; }).length;
    if (done < steps.length) {
      var list = h("div", { class: "hsteps" });
      steps.forEach(function (s) {
        var row = h(s[3] && !s[0] ? "a" : "div", { class: "hstep" + (s[0] ? " done" : ""), href: s[3] && !s[0] ? s[3] : null },
          h("span", { class: "hdot", "aria-hidden": "true" }, s[0] ? aic("check", 14) : null), h("span", { class: "hmain" }, h("b", { text: s[1] }), s[2] && !s[0] ? h("small", { text: s[2] }) : null));
        list.appendChild(row);
      });
      var setup = hcard("Getting started", done + " of " + steps.length, h("div", { class: "hbar" }, h("i", { class: "p" + done })), list);
      put(side, setup);
    }

    // side: start something
    var qa = hcard("Start something", "");
    var qbox = h("div", { class: "hqa" });
    qbox.appendChild(h("a", { class: "btn", href: "#/projects/new" }, aic("plus", 15), "New project"));
    qbox.appendChild(h("a", { class: "btn", href: "#/films/new" }, aic("plus", 15), "New film"));
    qbox.appendChild(h("a", { class: "btn", href: "#/rental" }, aic("plus", 15), "Add rental gear"));
    if (j.desk) qbox.appendChild(h("a", { class: "btn gold", href: "/desk#new", target: "_blank", rel: "noopener" }, "New quotation", aic("ext", 15)));
    qa.appendChild(qbox);
    put(side, qa);

    // side: the numbers, each one a shortcut
    var tiles = [
      ["#/projects", c.projects.published, "Projects", c.projects.draft ? c.projects.draft + " draft" + (c.projects.draft === 1 ? "" : "s") : "published"],
      ["#/films", c.films.published + c.films.inProjects, "Films", c.films.draft ? c.films.draft + " draft" + (c.films.draft === 1 ? "" : "s") : "on the website"],
      ["#/brands", c.brands, "Brands", "in the logo strip"],
      ["#/rental", c.gear, "Rental gear", "items listed"],
      ["#/crew", c.crew, "Behind the Lens", "crew cards"],
    ];
    if (c.team != null) tiles.push(["#/team", c.team, "Team", "people with access"]);
    put(side, hcard("At a glance", "", h("div", { class: "hstats" }, tiles.map(function (t) { return h("a", { class: "hstat", href: t[0] }, h("b", { text: String(t[1]) }), h("span", { text: t[2] }), h("small", { text: t[3] })); }))));

    // side: the Desk
    if (j.desk) {
      var dk = hcard("Desk", "Business");
      dk.appendChild(h("p", { class: "hnote", text: S.user.role === "owner" ? "Quotations, invoices, receipts and payments for rentals and productions, plus the inventory and the money overview." : "Make quotations, invoices and receipts, and record payments." }));
      dk.appendChild(h("a", { class: "btn", href: "/desk", target: "_blank", rel: "noopener" }, "Open the Desk", aic("ext", 15)));
      put(side, dk);
    }

    // last in the wide column: what the team did lately (keeps the two columns about the same height)
    var act = hcard("Latest activity", "", j.activity.length ? null : h("p", { class: "sub", text: "Nothing yet." }));
    j.activity.forEach(function (a) {
      act.appendChild(h("div", { class: "hact" }, h("span", { class: "hmain" }, h("b", { text: (ACTIONS[a.action] || a.action) + (a.target ? ": " + a.target : "") }), h("small", { text: (a.actor || "Someone not signed in") + " · " + ago(a.at) }))));
    });
    if (j.activity.length) act.appendChild(h("a", { class: "hmore", href: "#/activity" }, "See all activity", aic("right", 14)));
    put(main, act);
  });
}

/* a titled card for the Home page */
function hcard(title, sub) {
  var el = h("section", { class: "card hcard" }, h("div", { class: "hhead" }, h("h2", { text: title }), sub ? h("span", { class: "hsub", text: sub }) : null));
  for (var i = 2; i < arguments.length; i++) if (arguments[i]) el.appendChild(arguments[i]);
  return el;
}

/* the "Your website" card: live or waiting, with the Publish button */
function paintHomePublish(box) {
  clear(box);
  var p = S.publish || {}, pending = !!p.pending;
  var btn = h("button", { class: "btn primary", type: "button", text: pending ? "Publish changes" : "Publish again", disabled: !S.config.publish, title: S.config.publish ? "" : "Publishing is not connected yet (see README-SETUP)", onclick: function () { doPublish(btn); } });
  box.appendChild(h("div", { class: "hlive" + (pending ? " pending" : "") },
    h("span", { class: "hbadge", "aria-hidden": "true" }, aic(pending ? "clock" : "check", 16)),
    h("span", { class: "hmain" },
      h("b", { text: pending ? "You have changes that are not on the website yet" : "Everything is live" }),
      h("small", { text: pending ? "Your edits are saved. Press Publish and the website updates in about a minute." : (p.lastPublishAt ? "Last published " + ago(p.lastPublishAt) + (p.lastPublishBy ? " by " + p.lastPublishBy : "") + "." : "Nothing has been published from here yet.") }))));
  box.appendChild(h("div", { class: "hlinks" }, btn, h("a", { class: "btn", href: "/", target: "_blank", rel: "noopener" }, "View website", aic("ext", 15))));
  box.appendChild(h("p", { class: "hflow", text: "How it works: edit anything in the Website section, then publish." }));
}
