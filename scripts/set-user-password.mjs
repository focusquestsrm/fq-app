#!/usr/bin/env node

import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const email = process.argv[2];
const tempPassword = process.env.TEMP_USER_PASSWORD;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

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
