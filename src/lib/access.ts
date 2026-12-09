import { createClient } from "./supabase/server";
import { isFQ, type Profile, type Role } from "./types";

export function requireLoggedIn(profile: Profile | null): Profile {
  if (!profile) throw new Error("Authentication required.");
  return profile;
}

export function requireFQ(profile: Profile | null): Profile {
  const p = requireLoggedIn(profile);
  if (!isFQ(p.role)) throw new Error("FocusQuest access required.");
  return p;
}

export function requireSchoolAccess(profile: Profile | null, tenantId: string | null): string {
  const p = requireLoggedIn(profile);
  if (!tenantId) throw new Error("Select a school to continue.");
  if (!isFQ(p.role)) {
    if (!p.tenant_id) throw new Error("This account is not assigned to a school.");
    if (tenantId !== p.tenant_id) throw new Error("You can only work in your assigned school.");
    return p.tenant_id;
  }
  return tenantId;
}

export async function resolveTenantScope(
  profile: Profile | null,
  requestedTenantId: string | null,
  options: { allowAll?: boolean } = {}
): Promise<string | null> {
  const p = requireLoggedIn(profile);

  if (!isFQ(p.role)) {
    if (!p.tenant_id) throw new Error("This account is not assigned to a school.");
    if (requestedTenantId && requestedTenantId !== p.tenant_id) {
      throw new Error("You can only work in your assigned school.");
    }
    return p.tenant_id;
  }

  if (!requestedTenantId || requestedTenantId === "all") {
    if (options.allowAll !== false) return null;
    throw new Error("Select a school to continue.");
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("tenants")
    .select("id")
    .eq("id", requestedTenantId)
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error("Selected school was not found.");
  return requestedTenantId;
}

export function normalizeScopeSelection(profile: Profile | null, requestedScope: string | null): string {
  if (!profile) return "all";
  if (profile.tenant_id) return profile.tenant_id;
  const scope = String(requestedScope || "").trim();
  return scope === "all" || !scope ? "all" : scope;
}

export function isScopeAllowed(profile: Profile | null, requestedScope: string | null): boolean {
  if (!profile) return false;
  if (profile.tenant_id) {
    const scope = String(requestedScope || "").trim();
    return scope === "" || scope === profile.tenant_id;
  }
  return true;
}

export function isSchoolRoleForTenant(role: Role, tenantId: string | null, profileTenantId: string | null): boolean {
  if (!tenantId || !profileTenantId) return false;
  return role !== "superadmin" && role !== "accountmgr" && role !== "finance" && role !== "fqviewer" && tenantId === profileTenantId;
}
