// Who may use the Desk, and how much of it.
//   owner = everything.
//   staff = an editor whose "Desk access" switch is on (the default for editors): can open the Desk, make and edit documents, record payments and print.
//           They can NOT delete, change settings or inventory, read the activity log, back up / restore, or wipe anything (the server refuses those, see desk-ops.js).
//   null  = no Desk (a switched-off editor, a disabled account, nobody signed in).
export const deskAccess = (u) => (!u || u.disabled ? null : u.role === "owner" ? "owner" : u.role === "editor" && u.desk !== false ? "staff" : null);

// "does this person have Desk access" for display (the Team page and the admin menu); ignores whether the account is switched off
export const deskOn = (u) => !!u && (u.role === "owner" || (u.role === "editor" && u.desk !== false));
