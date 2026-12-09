"use server";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/queries";
import { isFQ } from "@/lib/types";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";

async function requireFQAdmin() {
  const profile = await getProfile();
  if (!profile || !isFQ(profile.role)) throw new Error("Tenant management is FocusQuest-only.");
  return profile;
}

export async function setScope(formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Authentication required.");

  const scope = String(formData.get("scope") || "").trim();
  const cookieStore = cookies();

  if (!isFQ(profile.role)) {
    cookieStore.set("scope", profile.tenant_id || "all", { path: "/" });
    revalidatePath("/", "layout");
    return;
  }

  const nextScope = scope === "all" ? "all" : scope || "all";
  if (nextScope !== "all") {
    const supabase = createClient();
    const { data, error } = await supabase.from("tenants").select("id").eq("id", nextScope).limit(1).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error("Selected school was not found.");
  }

  cookieStore.set("scope", nextScope, { path: "/" });
  revalidatePath("/", "layout");
}

// Toggle the FQ "Client View" preview (see a school as that school sees it).
export async function setClientView(formData: FormData) {
  const profile = await getProfile();
  if (!profile || !isFQ(profile.role)) throw new Error("Client View is for FocusQuest users only.");

  const on = String(formData.get("on") || "") === "1";
  const store = cookies();
  if (on) store.set("clientview", "1", { path: "/" });
  else store.set("clientview", "", { path: "/", maxAge: 0 });
  revalidatePath("/", "layout");
}

// Create a new school, or update an existing one when an `id` is present.
export async function saveTenant(formData: FormData) {
  await requireFQAdmin();
  const supabase = createClient();
  const id = String(formData.get("id") || "");
  // Revenue splits live on providers (Settings), not on the tenant.
  const fields = {
    name: String(formData.get("name") || "").trim(),
    short_code: String(formData.get("short_code") || "").trim().toUpperCase(),
    type: String(formData.get("type") || "HBCU"),
    contact: String(formData.get("contact") || ""),
  };
  if (id) {
    // Only the editable fields — leaves dsa/billing/live untouched.
    await supabase.from("tenants").update(fields).eq("id", id);
  } else {
    await supabase.from("tenants").insert({ ...fields, dsa: "Not started", billing: "Prospect", live: true });
  }
  revalidatePath("/schools");
  revalidatePath("/revenue");
  revalidatePath("/", "layout");
  redirect("/schools"); // clears the ?edit= param after saving
}

export async function deleteTenant(formData: FormData) {
  await requireFQAdmin();
  const supabase = createClient();
  await supabase.from("tenants").delete().eq("id", String(formData.get("id")));
  revalidatePath("/schools");
  revalidatePath("/", "layout");
}
