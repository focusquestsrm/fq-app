"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function normalizeCode(value: string) {
  return value.trim().replace(/\s+/g, "");
}

export async function verifyRecoveryCode(_prev: unknown, formData: FormData) {
  const email = normalizeEmail(String(formData.get("email") || ""));
  const token = normalizeCode(String(formData.get("code") || ""));

  if (!email) {
    return { error: "Enter your email address.", success: "" };
  }
  if (!token) {
    return { error: "Enter the 6-digit recovery code from your email.", success: "" };
  }
  if (token.length !== 6 || !/^\d+$/.test(token)) {
    return { error: "Recovery code must be a 6-digit number.", success: "" };
  }

  try {
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "recovery",
    });

    if (error) {
      const message = error.message.toLowerCase();
      if (message.includes("expired") || message.includes("invalid") || message.includes("not found")) {
        return { error: "That recovery code is invalid or expired. Please request a new one.", success: "" };
      }
      if (message.includes("already used") || message.includes("used")) {
        return { error: "That recovery code has already been used. Please request a new one.", success: "" };
      }
      if (message.includes("rate limit") || message.includes("too many requests")) {
        return { error: "Too many verification attempts. Please wait a moment and try again.", success: "" };
      }
      return { error: "We couldn’t verify that recovery code right now. Please try again.", success: "" };
    }

    redirect("/reset-password");
  } catch {
    return { error: "We couldn’t verify that recovery code right now. Please try again.", success: "" };
  }
}
