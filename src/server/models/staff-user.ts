import { Schema } from "mongoose";
import { define } from "./helpers";

/**
 * Read-only view of better-auth's admin users (collection `admin_user`), for queries that join admins to
 * campaign data. Accounts are created and changed only through better-auth (see services/auth/staff.ts).
 */
const schema = new Schema(
  {
    email: String,
    name: String,
    role: String,
    active: { type: Boolean, default: true },
  },
  { collection: "admin_user", strict: false, timestamps: true, autoIndex: false },
);
export const StaffUser = define("StaffUser", schema);
