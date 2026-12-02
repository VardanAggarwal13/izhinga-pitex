/**
 * Create (or reset) an admin account.
 *   npx tsx scripts/create-admin.ts <email> <password> [name] [--env=.env.local]
 * The password is only read from the command line and is never written to a file.
 * Use --env=.env.production.local to run against the production database.
 */
import mongoose from "mongoose";
import { connectDb } from "../src/lib/db/connect";
import { createStaffUser, listAdmins } from "../src/server/services/auth/staff";

async function main() {
  const args = process.argv.slice(2);
  const envFile = args.find((a) => a.startsWith("--env="))?.slice(6) ?? ".env.local";
  const [email, password, name] = args.filter((a) => !a.startsWith("--"));
  if (!email || !password) throw new Error("Usage: create-admin <email> <password> [name] [--env=file]");
  process.loadEnvFile(envFile);
  await connectDb();
  if ((await listAdmins()).some((a) => a.email === email.toLowerCase())) {
    console.log("An admin with that email already exists:", email);
  } else {
    await createStaffUser({ email, password, name });
    console.log("Created admin", email);
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
