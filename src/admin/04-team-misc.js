/* LUMO ADMIN: team (owners), activity, settings, account. */
function viewTeam(host) {
  host.appendChild(h("div", { class: "head" }, h("div", {}, h("h1", { text: "Team" }), h("p", { class: "sub", text: "Everyone who can sign in. Editors add and edit projects, and can use a limited Desk (documents and payments only). Owners also manage the team, settings and the full Desk." }))));
  var list = h("div", { class: "card" }, h("p", { class: "sub", text: "Loading…" }));
  var addCard = h("section", { class: "card" });
  host.appendChild(list); host.appendChild(addCard);

  function tempDialog(title, email, pw) {
    return dialog(function (close) {
      return h("div", { class: "dbody" }, h("h2", { text: title }),
        h("p", { text: "Give this temporary password to " + email + " privately (a direct message, not a group chat). It is shown only once. They must choose their own password on first sign-in." }),
        h("p", { class: "mono keybox", text: pw }),
        h("div", { class: "dbtns" }, h("button", { class: "btn", type: "button", text: "Copy", onclick: function () { copyText(pw, "Temporary password copied"); } }), h("button", { class: "btn primary", type: "button", text: "Done", onclick: function () { close(true); } })));
    });
  }
  function paint() {
    api("users.list").then(function (j) {
      clear(list);
      if (!j.ok) { list.appendChild(h("p", { class: "err", text: j.message })); return; }
      list.appendChild(h("div", { class: "utable" }, j.users.map(function (u) {
        var me = u.id === S.user.id;
        var act = function (op, body, okMsg, confirmOpts) {
          var run = function () { return api(op, body).then(function (r) { if (!r.ok) { toast(r.message || "Failed", "bad"); return; } toast(okMsg, "ok"); if (r.tempPassword) return tempDialog("Temporary password", u.email, r.tempPassword).then(paint); paint(); }); };
          return confirmOpts ? confirmBox(confirmOpts).then(function (y) { if (y) run(); }) : run();
        };
        return h("div", { class: "urow" },
          h("div", { class: "umain" }, h("b", { text: u.name + (me ? " (you)" : "") }), h("small", { text: u.email })),
          h("div", { class: "uflags" }, chip(u.role === "owner" ? "Owner" : "Editor", u.role === "owner" ? "gold" : ""), u.disabled ? chip("Switched off", "archived") : null, u.role === "owner" ? chip("Full Desk", "gold") : (u.desk ? chip("Limited Desk", "published") : chip("No Desk", "draft")), u.mfa ? chip("2-step on", "published") : chip(u.mustChange ? "Has not signed in yet" : "2-step not set", "draft")),
          h("div", { class: "umeta", text: u.lastLoginAt ? "Last sign-in " + ago(u.lastLoginAt) : "Never signed in" }),
          h("div", { class: "uacts" },
            h("select", { "aria-label": "Role for " + u.email, value: u.role, onchange: function (e) { act("users.setRole", { id: u.id, role: e.target.value }, "Role updated", { title: "Change role?", body: u.email + " will be signed out and will need to sign in again.", ok: "Change role" }); } },
              h("option", { value: "editor", text: "Editor", selected: u.role === "editor" }), h("option", { value: "owner", text: "Owner", selected: u.role === "owner" })),
            u.role !== "owner" ? h("button", { class: "btn sm", type: "button", text: u.desk ? "Desk: on" : "Desk: off", title: u.desk ? "They can use the limited Desk. Click to switch it off." : "They cannot open the Desk. Click to give them the limited Desk.", onclick: function () { act("users.setDesk", { id: u.id, on: !u.desk }, u.desk ? "Desk switched off for " + u.name : u.name + " can now use the limited Desk"); } }) : null,
            !me ? h("button", { class: "btn sm", type: "button", text: "Reset password", onclick: function () { act("users.resetPassword", { id: u.id }, "New temporary password created", { title: "Reset password?", body: u.email + " will be signed out everywhere and given a new temporary password.", ok: "Reset" }); } }) : null,
            !me ? h("button", { class: "btn sm", type: "button", text: "Reset 2-step", onclick: function () { act("users.resetMfa", { id: u.id }, "2-step reset. They will set it up again at next sign-in.", { title: "Reset their 2-step check?", body: "Use this when they lost their phone and recovery codes.", ok: "Reset" }); } }) : null,
            !me ? h("button", { class: "btn sm", type: "button", text: u.disabled ? "Switch on" : "Switch off", onclick: function () { act("users.setDisabled", { id: u.id, disabled: !u.disabled }, u.disabled ? "Switched on" : "Switched off", u.disabled ? null : { title: "Switch off " + u.name + "?", body: "They are signed out and cannot sign in until you switch them on again.", ok: "Switch off" }); } }) : null,
            !me ? h("button", { class: "btn sm danger", type: "button", text: "Remove", onclick: function () { act("users.delete", { id: u.id }, "Removed", { title: "Remove " + u.name + "?", body: "Their account is deleted. Projects they added stay.", ok: "Remove", danger: true }); } }) : null));
      })));
    });
  }
  var email = h("input", { type: "email", required: true, autocomplete: "off" }), name = h("input", { type: "text", required: true, maxlength: "60", autocomplete: "off" });
  var role = h("select", {}, h("option", { value: "editor", text: "Editor: projects + limited Desk" }), h("option", { value: "owner", text: "Owner: also manages team and settings" }));
  var err = h("p", { class: "err", role: "alert" }), btn = h("button", { class: "btn primary", type: "submit", text: "Add person" });
  addCard.appendChild(h("h2", { text: "Add a teammate" }));
  addCard.appendChild(h("form", {
    onsubmit: function (e) {
      e.preventDefault(); err.textContent = ""; busy(btn, true, "Adding…");
      api("users.create", { email: email.value, name: name.value, role: role.value }).then(function (j) {
        busy(btn, false);
        if (!j.ok) { err.textContent = (j.fields && Object.values(j.fields).join(" ")) || j.message; return; }
        email.value = ""; name.value = ""; paint();
        tempDialog("Account created", j.user.email, j.tempPassword);
      });
    },
  }, h("div", { class: "grid3" }, field("Name", name), field("Email", email), field("Role", role)), err, btn));
  paint();
}

var ACTIONS = {
  "setup.owner": "Created the first owner", "login.password": "Entered password", "login.fail": "Wrong password", "login.locked": "Blocked: too many attempts", "logout": "Signed out", "logout.all": "Signed out everywhere",
  "mfa.ok": "Signed in (2-step)", "mfa.recovery": "Signed in with a recovery code", "mfa.fail": "Wrong 2-step code", "mfa.locked": "Blocked: too many wrong codes", "mfa.enrolled": "Turned on 2-step",
  "password.changed": "Changed password", "password.fail": "Wrong current password", "denied": "Tried something not allowed for their role", "setup.badtoken": "Wrong setup token",
  "project.create": "Added project", "project.update": "Edited project", "project.status": "Changed project status", "project.delete": "Deleted project",
  "user.create": "Added teammate", "user.role": "Changed role", "user.desk.on": "Gave a person the Desk", "user.desk.off": "Took the Desk from a person", "user.disable": "Switched a person off", "user.enable": "Switched a person on", "user.resetpw": "Reset a password", "user.resetmfa": "Reset 2-step", "user.delete": "Removed a person",
  "project.highlight": "Changed a highlight", "film.feature": "Changed a film on Featured films", "film.create": "Added film", "film.update": "Edited film", "film.status": "Changed film visibility", "film.delete": "Deleted film", "brands.save": "Saved the brands strip",
  "settings.save": "Changed settings", "publish": "Published the site",
};
function viewActivity(host) {
  host.appendChild(h("div", { class: "head" }, h("div", {}, h("h1", { text: "Activity" }), h("p", { class: "sub", text: "Who did what, newest first. Kept for about 13 months." }))));
  var body = h("div", { class: "card atable" }), more = h("button", { class: "btn", type: "button", text: "Load older" });
  host.appendChild(body); host.appendChild(h("p", { class: "center" }, more));
  var last = null;
  function load() {
    busy(more, true, "Loading…");
    api("audit.list", last ? { before: last } : {}).then(function (j) {
      busy(more, false);
      if (!j.ok) { body.appendChild(h("p", { class: "err", text: j.message })); return; }
      j.rows.forEach(function (r) {
        var bad = /fail|locked|denied|badtoken/.test(r.action);
        body.appendChild(h("div", { class: "arow" + (bad ? " warn" : "") },
          h("span", { class: "atime", text: new Date(r.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) }),
          h("span", { class: "awho", text: r.actor || "Someone not signed in" }),
          h("span", { class: "awhat", text: (ACTIONS[r.action] || r.action) + (r.target ? ": " + r.target : "") }),
          h("span", { class: "aip", text: r.ip })));
      });
      if (j.rows.length) last = j.rows[j.rows.length - 1].at;
      more.hidden = j.rows.length < 60;
      if (!body.children.length) body.appendChild(h("p", { class: "sub", text: "Nothing yet." }));
    });
  }
  load(); more.addEventListener("click", load);
}

function viewSettings(host) {
  var days = h("input", { type: "number", min: "1", max: "365", value: S.settings.recentDays }), max = h("input", { type: "number", min: "1", max: "12", value: S.settings.recentMax });
  var err = h("p", { class: "err", role: "alert" }), btn = h("button", { class: "btn primary", type: "submit", text: "Save settings" });
  host.appendChild(h("div", { class: "head" }, h("div", {}, h("h1", { text: "Site settings" }), h("p", { class: "sub", text: "How the website behaves. Right now: the rules for the “Recently delivered” bar on the Home and Catalog pages." }))));
  host.appendChild(h("form", { class: "card", onsubmit: function (e) {
    e.preventDefault(); err.textContent = ""; busy(btn, true, "Saving…");
    api("settings.save", { recentDays: Number(days.value), recentMax: Number(max.value) }).then(function (j) {
      busy(btn, false);
      if (!j.ok) { err.textContent = (j.fields && Object.values(j.fields).join(" ")) || j.message; return; }
      S.settings = j.settings; S.publish = j.publish; refreshPublish(); toast("Saved. Publish to apply it to the website.", "ok");
    });
  } },
    h("h2", { text: "The “Recently delivered” bar" }),
    h("div", { class: "grid2" },
      field("Automatic window (days)", days, "A project counts as recent for this many days after its delivery date."),
      field("Most items on the bar", max, "Never more than this many. The Home page shows the newest 3 or 4 of them.")),
    h("p", { class: "hint", text: "Projects set to “Always” are kept on the bar first; automatic ones fill the remaining spots, newest first." }), err, btn));
}

function viewAccount(host) {
  var cur = h("input", { type: "password", autocomplete: "current-password", required: true }), nw = h("input", { type: "password", autocomplete: "new-password", required: true }), nw2 = h("input", { type: "password", autocomplete: "new-password", required: true });
  var err = h("p", { class: "err", role: "alert" }), btn = h("button", { class: "btn primary", type: "submit", text: "Change password" });
  host.appendChild(h("div", { class: "head" }, h("div", {}, h("h1", { text: "My account" }), h("p", { class: "sub", text: S.user.name + " · " + S.user.email + " · " + (S.user.role === "owner" ? "Owner" : "Editor") }))));
  host.appendChild(h("form", { class: "card", onsubmit: function (e) {
    e.preventDefault(); err.textContent = "";
    if (nw.value !== nw2.value) { err.textContent = "The two new passwords are not the same."; return; }
    busy(btn, true, "Saving…");
    api("me.password", { current: cur.value, next: nw.value }).then(function (j) {
      busy(btn, false);
      if (!j.ok) { err.textContent = j.message; return; }
      cur.value = nw.value = nw2.value = ""; toast("Password changed. Other devices were signed out.", "ok");
    });
  } }, h("h2", { text: "Change password" }), field("Current password", cur), h("div", { class: "grid2" }, field("New password", nw, "At least 12 characters."), field("New password again", nw2)), err, btn));
  host.appendChild(h("section", { class: "card" }, h("h2", { text: "2-step check" }),
    h("p", { text: "On. " + S.user.recoveryLeft + " recovery code" + (S.user.recoveryLeft === 1 ? "" : "s") + " left." }),
    h("p", { class: "hint", text: "Lost your phone? Sign in with a recovery code, or ask an owner to reset your 2-step check." })));
  host.appendChild(devicesCard());
  host.appendChild(h("section", { class: "card" }, h("h2", { text: "Sessions" }),
    h("p", { class: "hint", text: "Without “Remember this device” you are signed out after 2 hours of no activity, and after 12 hours at most. On a remembered device the admin signs you back in quietly." }),
    h("button", { class: "btn", type: "button", text: "Sign out on all devices", onclick: function () { api("me.logoutAll").then(function () { S.state = "anon"; S.user = null; S.csrf = ""; S.dirty = false; render(); }); } })));
}

/* the devices that were told "remember me" (each can be forgotten) */
function devicesCard() {
  var list = h("div", { class: "devlist" }, h("p", { class: "hint", text: "Loading…" }));
  function load() {
    api("me.devices").then(function (j) {
      clear(list);
      if (!j.ok) { list.appendChild(h("p", { class: "err", text: j.message || "Could not load the devices." })); return; }
      if (!j.devices.length) { list.appendChild(h("p", { class: "hint", text: "No remembered devices. Tick “Remember this device” when you sign in on your own computer or phone." })); return; }
      j.devices.forEach(function (d) {
        var btn = h("button", { class: "btn sm danger", type: "button", text: "Forget", onclick: function () {
          btn.disabled = true;
          api("me.forgetDevice", { id: d.id }).then(function (r) {
            if (!r.ok) { btn.disabled = false; toast(r.message || "Could not forget it.", "bad"); return; }
            toast(d.current ? "This device was forgotten. You will sign in with your password next time." : "Device forgotten.", "ok");
            load();
          });
        } });
        list.appendChild(h("div", { class: "devrow" },
          h("span", { class: "devmain" }, h("b", {}, d.label, d.current ? chip("This device", "gold") : null),
            h("small", { text: "Signed in " + fmtDate(new Date(d.createdAt).toISOString().slice(0, 10)) + " · last used " + ago(d.lastUsed) })), btn));
      });
    });
  }
  load();
  return h("section", { class: "card" }, h("h2", { text: "Remembered devices" }),
    h("p", { class: "hint", text: "These browsers sign in without a password or code for up to 30 days after their last visit. Forget any you do not recognise. Managing people (the Team page) still asks for a fresh code." }),
    list);
}
