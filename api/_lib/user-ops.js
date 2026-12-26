// Team management (owners only): add people, change roles, reset passwords / 2-factor, switch people off.
import { hashPassword, randomHex, tempPassword } from "./crypto.js";
import { destroyUserSessions } from "./session.js";
import { audit } from "./guard.js";
import { deskOn } from "./desk-access.js";
import { Fail, Bad, email as vEmail, clean, oneOf, recordId } from "./validate.js";

const ROLES = ["owner", "editor"];
const view = (u) => ({
  id: u._id, email: u.email, name: u.name, role: u.role, mfa: !!(u.totp && u.totp.enabled), mustChange: !!u.mustChange, desk: deskOn(u),
  disabled: !!u.disabled, lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : "", createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : "",
});

const activeOwners = (db) => db.collection("users").countDocuments({ role: "owner", disabled: { $ne: true } });

async function target(ctx, b) {
  const id = recordId(b.id);
  const u = await ctx.db.collection("users").findOne({ _id: id });
  if (!u) throw new Fail(404, "not_found", "That person was not found.");
  return u;
}
// the last working owner can never be demoted, switched off or removed (otherwise nobody could manage the team anymore)
async function guardLastOwner(ctx, u, what) {
  if (u.role === "owner" && !u.disabled && (await activeOwners(ctx.db)) <= 1) throw new Fail(409, "last_owner", `You cannot ${what} the only owner. Make someone else an owner first.`);
}

export async function opUsersList(ctx) {
  const list = await ctx.db.collection("users").find({}).sort({ createdAt: 1 }).limit(200).toArray();
  return { users: list.map(view) };
}

export async function opUsersCreate(ctx, b) {
  const { db, secret } = ctx;
  const em = vEmail(b.email), name = clean(b.name, { min: 1, max: 60, field: "name", label: "Name" });
  const role = oneOf(b.role, ROLES, "role");
  const temp = tempPassword();
  const user = { _id: randomHex(12), email: em, name, role, passHash: await hashPassword(temp, secret), mustChange: true, totp: { enabled: false, secretEnc: "", lastStep: 0 }, recovery: [], disabled: false, createdAt: new Date(), createdBy: ctx.user._id };
  try { await db.collection("users").insertOne(user); } catch (e) { if (e && e.code === 11000) throw new Bad("That email already has an account.", "email", 409); throw e; }
  await audit(db, ctx, "user.create", em, { role });
  return { user: view(user), tempPassword: temp };
}

export async function opUsersSetRole(ctx, b) {
  const u = await target(ctx, b);
  const role = oneOf(b.role, ROLES, "role");
  if (u.role === role) return { user: view(u) };
  if (role !== "owner") await guardLastOwner(ctx, u, "demote");
  await ctx.db.collection("users").updateOne({ _id: u._id }, { $set: { role } });
  await destroyUserSessions(ctx.db, u._id, u._id === ctx.user._id ? ctx.sess._id : null); // permissions changed: sign them in again
  await audit(ctx.db, ctx, "user.role", u.email, { role });
  return { user: view({ ...u, role }) };
}

// the Desk switch: owners always have the Desk; an editor has it unless an owner switches it off. Takes effect on their very next request (no sign-out needed).
export async function opUsersSetDesk(ctx, b) {
  const u = await target(ctx, b);
  if (typeof b.on !== "boolean") throw new Bad("Say whether Desk access is on or off.", "on");
  if (u.role === "owner") throw new Fail(409, "owner", "Owners always have the Desk.");
  if ((u.desk !== false) === b.on) return { user: view(u) };
  await ctx.db.collection("users").updateOne({ _id: u._id }, { $set: { desk: b.on } });
  await audit(ctx.db, ctx, b.on ? "user.desk.on" : "user.desk.off", u.email);
  return { user: view({ ...u, desk: b.on }) };
}

export async function opUsersSetDisabled(ctx, b) {
  const u = await target(ctx, b);
  const disabled = b.disabled === true;
  if (u._id === ctx.user._id) throw new Fail(409, "self", "You cannot switch yourself off. Ask another owner.");
  if (disabled) await guardLastOwner(ctx, u, "switch off");
  await ctx.db.collection("users").updateOne({ _id: u._id }, { $set: { disabled } });
  if (disabled) await destroyUserSessions(ctx.db, u._id);
  await audit(ctx.db, ctx, disabled ? "user.disable" : "user.enable", u.email);
  return { user: view({ ...u, disabled }) };
}

export async function opUsersResetPassword(ctx, b) {
  const u = await target(ctx, b);
  if (u._id === ctx.user._id) throw new Fail(409, "self", "Change your own password from the Account page.");
  const temp = tempPassword();
  await ctx.db.collection("users").updateOne({ _id: u._id }, { $set: { passHash: await hashPassword(temp, ctx.secret), mustChange: true } });
  await destroyUserSessions(ctx.db, u._id);
  await audit(ctx.db, ctx, "user.resetpw", u.email);
  return { user: view({ ...u, mustChange: true }), tempPassword: temp };
}

export async function opUsersResetMfa(ctx, b) {
  const u = await target(ctx, b);
  if (u._id === ctx.user._id) throw new Fail(409, "self", "Ask another owner to reset your 2-factor.");
  await ctx.db.collection("users").updateOne({ _id: u._id }, { $set: { totp: { enabled: false, secretEnc: "", lastStep: 0 }, recovery: [] } });
  await destroyUserSessions(ctx.db, u._id);
  await audit(ctx.db, ctx, "user.resetmfa", u.email);
  return { user: view({ ...u, totp: { enabled: false } }) };
}

export async function opUsersDelete(ctx, b) {
  const u = await target(ctx, b);
  if (u._id === ctx.user._id) throw new Fail(409, "self", "You cannot remove yourself. Ask another owner.");
  await guardLastOwner(ctx, u, "remove");
  await ctx.db.collection("users").deleteOne({ _id: u._id });
  await destroyUserSessions(ctx.db, u._id);
  await audit(ctx.db, ctx, "user.delete", u.email);
  return {};
}
