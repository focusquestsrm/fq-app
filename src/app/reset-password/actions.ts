"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export async function updatePassword(_prev: unknown, formData: FormData) {
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");

  if (!password || !confirm) {
    return { error: "Enter and confirm your new password." };
  }
  if (password.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }
  if (password !== confirm) {
    return { error: "Passwords do not match. Please try again." };
  }

  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login?error=invalid_or_expired_link");
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return { error: error.message || "We couldn’t update your password. Please try again." };
  }

  redirect("/login?message=password_reset_successful");
}
