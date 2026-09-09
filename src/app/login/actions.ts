"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function normalizeCode(value: string) {
  return value.trim();
}

export async function signIn(_prev: unknown, formData: FormData) {
  const email = normalizeEmail(String(formData.get("email") || ""));
  const password = String(formData.get("password") || "");

  if (!email) return { error: "Enter your email address.", success: "" };
  if (!password) return { error: "Enter your password.", success: "" };

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("invalid login credentials") || message.includes("invalid email or password")) {
      return { error: "That email or password is incorrect. Please try again.", success: "" };
    }
    return { error: "We couldn’t sign you in right now. Please try again.", success: "" };
  }

  redirect("/dashboard");
}

export async function sendSignInCode(_prev: unknown, formData: FormData) {
  const email = normalizeEmail(String(formData.get("email") || ""));
  if (!email) {
    return { error: "Enter your email address.", success: "", email: "" };
  }

  const supabase = createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false },
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("user not found") || message.includes("not found") || message.includes("no user")) {
      return {
        error: "If this email is authorized for FocusQuest Strata, a sign-in code will be sent.",
        success: "",
        email,
      };
    }
    if (message.includes("rate limit") || message.includes("too many requests")) {
      return { error: "Please wait a moment before requesting another code.", success: "", email };
    }
    return { error: "We couldn’t send a sign-in code right now. Please try again.", success: "", email };
  }

  return { error: "", success: "We sent a sign-in code to your email.", email };
}

export async function verifySignInCode(_prev: unknown, formData: FormData) {
  const email = normalizeEmail(String(formData.get("email") || ""));
  const token = normalizeCode(String(formData.get("code") || ""));

  if (!email) {
    return { error: "Enter your email address.", success: "" };
  }
  if (!token) {
    return { error: "Enter the sign-in code from your email.", success: "" };
  }
  if (!/^\d+$/.test(token)) {
    return { error: "Sign-in code must contain only numbers.", success: "" };
  }

  try {
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "email",
    });

    if (error) {
      const message = error.message.toLowerCase();
      if (message.includes("expired") || message.includes("invalid") || message.includes("not found")) {
        return { error: "That sign-in code is invalid or expired. Please request a new one.", success: "" };
      }
      if (message.includes("already used") || message.includes("used")) {
        return { error: "That sign-in code has already been used. Please request a new one.", success: "" };
      }
      if (message.includes("rate limit") || message.includes("too many requests")) {
        return { error: "Too many verification attempts. Please wait a moment and try again.", success: "" };
      }
      return { error: "We couldn’t verify that sign-in code right now. Please try again.", success: "" };
    }

    redirect("/dashboard");
  } catch {
    return { error: "We couldn’t verify that sign-in code right now. Please try again.", success: "" };
  }
}

export async function signOut() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
