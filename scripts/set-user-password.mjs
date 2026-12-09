#!/usr/bin/env node

import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const envPath = new URL("../.env.local", import.meta.url);
const envFile = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";

const env = {};
for (const line of envFile.split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
  const [key, ...rest] = trimmed.split("=");
  env[key.trim()] = rest.join("=").trim();
}

const email = process.argv[2];
const tempPassword = process.env.TEMP_USER_PASSWORD;
const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;

if (!email) {
  console.error("Usage: TEMP_USER_PASSWORD=\"YourTemporaryPassword\" npm run set-user-password -- danielle@focusquest.com");
  process.exit(1);
}

if (!tempPassword) {
  console.error("Missing TEMP_USER_PASSWORD. Set it before running this local script.");
  process.exit(1);
}

if (!serviceRoleKey || !supabaseUrl) {
  console.error("Missing Supabase local admin configuration. Add the following to .env.local:");
  console.error("NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co");
  console.error("SUPABASE_SERVICE_ROLE_KEY=your-service-role-key");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data: userList, error: listError } = await supabase.auth.admin.listUsers();
if (listError) {
  console.error("Unable to look up users.");
  process.exit(1);
}

const existingUser = userList.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
if (!existingUser) {
  console.error(`No existing user found for ${email}`);
  process.exit(1);
}

const { data, error } = await supabase.auth.admin.updateUserById(existingUser.id, { password: tempPassword });
if (error) {
  console.error("Unable to update password for the existing user.");
  console.error(error.message);
  process.exit(1);
}

if (data.user) {
  console.log(`Password updated successfully for ${email}`);
}
