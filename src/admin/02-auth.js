/* LUMO ADMIN: sign-in screens (setup, password, 2-factor, forced password change, 2-factor enrolment, recovery codes). */
function applySession(j) {
  S.state = j.state; if (j.csrf) S.csrf = j.csrf;
  if (j.user) S.user = j.user;
  if (j.config) S.config = j.config;
  if (j.settings) S.settings = j.settings;
  if (j.publish) S.publish = j.publish;
  S.missing = j.missing || [];
  render();
}

function authCard(title, sub, children) {
  return h("main", { class: "authwrap" },
    h("div", { class: "authcard" },
      brandLine(false),
      h("h1", { text: title }), sub ? h("p", { class: "sub", text: sub }) : null, children,
      h("p", { class: "legal", text: "Private area for the Lumo team. Everything here is logged." })));
}
function submitBtn(text) { return h("button", { class: "btn primary block", type: "submit", text: text }); }

function viewConfig() {
  return authCard("Almost there", "The server is not fully set up yet.", [
    h("p", {}, "Add these settings in Vercel (Project, Settings, Environment Variables), then redeploy:"),
    h("ul", { class: "mono" }, S.missing.map(function (m) { return h("li", { text: m }); })),
    h("p", { class: "hint", text: "Step-by-step help is in README-SETUP.md." })]);
}

function viewSetup() {
  var token = h("input", { type: "password", autocomplete: "off", required: true });
  var name = h("input", { type: "text", autocomplete: "name", required: true });
  var email = h("input", { type: "email", autocomplete: "username", required: true });
  var pw = h("input", { type: "password", autocomplete: "new-password", required: true });
  var err = h("p", { class: "err", role: "alert" }), btn = submitBtn("Create owner account");
  var form = h("form", {
    onsubmit: function (e) {
      e.preventDefault(); err.textContent = ""; busy(btn, true, "Creating…");
      api("setup.create", { token: token.value, name: name.value, email: email.value, password: pw.value }).then(function (j) {
        busy(btn, false);
        if (!j.ok) { err.textContent = (j.fields && j.fields.password) || j.message || "Could not create the account."; return; }
        applySession(j);
      });
    },
  }, field("Setup token", token, "The SETUP_TOKEN you saved in Vercel."), field("Your name", name), field("Your email", email), field("Password", pw, "At least 12 characters. A short sentence is great."), err, btn);
  return authCard("Create the first owner", "This page only works once. After this, it closes for good.", form);
}

function viewSetupClosed() {
  return authCard("Setup is not enabled", "", [h("p", {}, "Add SETUP_TOKEN (16+ random characters) in Vercel, redeploy, then reload this page.")]);
}

function viewLogin() {
  var email = h("input", { type: "email", autocomplete: "username", required: true, autofocus: true });
  var pw = h("input", { type: "password", autocomplete: "current-password", required: true });
  var rem = h("input", { type: "checkbox", id: "rememberDevice" });
  try { rem.checked = localStorage.getItem("lumo-admin-remember") === "1"; } catch (e) { /* storage blocked: just unticked */ }
  var remBox = h("label", { class: "check rem" }, rem, h("span", {}, h("b", { text: "Remember this device for 30 days" }), h("small", { text: "Only on your own computer or phone. You will not need the password or the code here again, and “Sign out” forgets it." })));
  var err = h("p", { class: "err", role: "alert" }), btn = submitBtn("Continue");
  var form = h("form", {
    onsubmit: function (e) {
      e.preventDefault(); err.textContent = ""; busy(btn, true, "Checking…");
      try { localStorage.setItem("lumo-admin-remember", rem.checked ? "1" : "0"); } catch (e2) { /* ignore */ }
      api("login", { email: email.value, password: pw.value, remember: rem.checked }).then(function (j) {
        busy(btn, false);
        if (!j.ok) { err.textContent = j.message || "Could not sign in."; pw.value = ""; pw.focus(); return; }
        applySession(j);
      });
    },
  }, field("Email", email), field("Password", pw), remBox, err, btn);
  return authCard("Sign in", "Use your team account.", form);
}

function viewMfa() {
  var code = h("input", { type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "7", required: true, autofocus: true, class: "code" });
  var rec = h("input", { type: "text", autocomplete: "off", maxlength: "12", class: "code", placeholder: "XXXX-XXXX" });
  var err = h("p", { class: "err", role: "alert" }), btn = submitBtn("Verify");
  var recBox = h("div", { class: "recbox", hidden: true }, field("Recovery code", rec, "Each recovery code works once."));
  var useRec = false;
  var toggle = h("button", { class: "linkbtn", type: "button", text: "Use a recovery code instead", onclick: function () {
    useRec = !useRec; recBox.hidden = !useRec; codeField.hidden = useRec;
    toggle.textContent = useRec ? "Use my authenticator app instead" : "Use a recovery code instead";
    (useRec ? rec : code).focus();
  } });
  var codeField = field("6-digit code", code, "Open your authenticator app and type the current code.");
  var form = h("form", {
    onsubmit: function (e) {
      e.preventDefault(); err.textContent = ""; busy(btn, true, "Checking…");
      api("mfa.verify", useRec ? { recovery: rec.value } : { code: code.value }).then(function (j) {
        busy(btn, false);
        if (!j.ok) { err.textContent = j.message || "That did not work."; code.value = ""; rec.value = ""; return; }
        applySession(j);
        if (useRec && j.user && j.user.recoveryLeft <= 2) toast("Only " + j.user.recoveryLeft + " recovery codes left. Ask an owner to reset your 2-factor to get new ones.", "warn");
      });
    },
  }, codeField, recBox, err, btn, h("p", { class: "center" }, toggle));
  return authCard("Two-step check", "Signed in as " + (S.user ? S.user.email : "") + ".", [form, h("p", { class: "center" }, h("button", { class: "linkbtn", type: "button", text: "Cancel and sign out", onclick: signOut }))]);
}

function viewChange() {
  var cur = h("input", { type: "password", autocomplete: "current-password", required: true });
  var nw = h("input", { type: "password", autocomplete: "new-password", required: true });
  var nw2 = h("input", { type: "password", autocomplete: "new-password", required: true });
  var err = h("p", { class: "err", role: "alert" }), btn = submitBtn("Save new password");
  var form = h("form", {
    onsubmit: function (e) {
      e.preventDefault(); err.textContent = "";
      if (nw.value !== nw2.value) { err.textContent = "The two new passwords are not the same."; return; }
      busy(btn, true, "Saving…");
      api("me.password", { current: cur.value, next: nw.value }).then(function (j) {
        busy(btn, false);
        if (!j.ok) { err.textContent = j.message || "Could not change the password."; return; }
        applySession(j);
      });
    },
  }, field("Temporary password", cur, "The one an owner gave you."), field("New password", nw, "At least 12 characters. A short sentence is great."), field("New password again", nw2), err, btn);
  return authCard("Choose your own password", "You are using a temporary password, so pick a personal one before continuing.", [form, h("p", { class: "center" }, h("button", { class: "linkbtn", type: "button", text: "Sign out", onclick: signOut }))]);
}

function viewEnroll() {
  var box = h("div", { class: "enroll" }, h("p", { class: "sub", text: "Preparing your code…" }));
  var code = h("input", { type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "7", required: true, class: "code" });
  var err = h("p", { class: "err", role: "alert" }), btn = submitBtn("Turn on 2-step check");
  var form = h("form", {
    onsubmit: function (e) {
      e.preventDefault(); err.textContent = ""; busy(btn, true, "Checking…");
      api("mfa.enroll.confirm", { code: code.value }).then(function (j) {
        busy(btn, false);
        if (!j.ok) { err.textContent = j.message || "That code is not right."; code.value = ""; return; }
        S.csrf = j.csrf || S.csrf; if (j.user) S.user = j.user; if (j.config) S.config = j.config; if (j.settings) S.settings = j.settings; if (j.publish) S.publish = j.publish;
        S.state = "recovery"; mount(viewRecovery(j.recoveryCodes));
      });
    },
  }, field("Code from the app", code, "Type the 6 digits the app shows now."), err, btn);
  api("mfa.enroll.start").then(function (j) {
    clear(box);
    if (!j.ok) { box.appendChild(h("p", { class: "err", text: j.message || "Could not start. Reload the page." })); return; }
    box.appendChild(h("ol", { class: "steps" },
      h("li", { text: "Install an authenticator app on your phone (Google Authenticator, Microsoft Authenticator, Authy or 1Password)." }),
      h("li", { text: "In the app, add an account and scan this picture:" })));
    box.appendChild(h("img", { class: "qr", src: j.qr, alt: "QR code for your authenticator app", width: "220", height: "220" }));
    box.appendChild(h("details", {}, h("summary", { text: "Can't scan? Type this key instead" }), h("p", { class: "mono keybox", text: j.secret })));
    box.appendChild(h("ol", { class: "steps", start: "3" }, h("li", { text: "Type the 6-digit code the app shows:" })));
  });
  return authCard("Turn on the 2-step check", "Every team account needs it. It keeps the site safe even if a password leaks.", [box, form, h("p", { class: "center" }, h("button", { class: "linkbtn", type: "button", text: "Sign out", onclick: signOut }))]);
}

function viewRecovery(codes) {
  var ok = h("input", { type: "checkbox" });
  var go = h("button", { class: "btn primary block", type: "button", text: "Continue to the admin", disabled: true, onclick: function () { S.state = "ok"; render(); } });
  ok.addEventListener("change", function () { go.disabled = !ok.checked; });
  return authCard("Save your recovery codes", "If you lose your phone, each of these codes lets you in once. They are shown only now.", [
    h("div", { class: "codes mono" }, codes.map(function (c) { return h("span", { text: c }); })),
    h("div", { class: "row" },
      h("button", { class: "btn", type: "button", text: "Copy all", onclick: function () { copyText(codes.join("\n"), "Recovery codes copied"); } }),
      h("button", { class: "btn", type: "button", text: "Print", onclick: function () { window.print(); } })),
    h("label", { class: "check" }, ok, h("span", { text: "I saved these somewhere safe (password manager or printed)." })),
    go]);
}

function signOut() {
  api("logout").then(function () { S.state = "anon"; S.user = null; S.csrf = ""; S.dirty = false; location.hash = ""; render(); });
}
