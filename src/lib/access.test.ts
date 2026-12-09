import test from "node:test";
import assert from "node:assert/strict";

import {
  requireLoggedIn,
  requireFQ,
  requireSchoolAccess,
  resolveTenantScope,
  normalizeScopeSelection,
  isScopeAllowed,
} from "./access";
import { canEdit, type Role } from "./types";

const profile = (role: Role, tenantId: string | null = null) => ({
  id: "user-1",
  full_name: "Test User",
  email: "test@example.com",
  role,
  tenant_id: tenantId,
  status: "Active",
});

test("requireLoggedIn rejects unauthenticated users", () => {
  assert.throws(() => requireLoggedIn(null), /Authentication required/);
});

test("school user cannot request another school", () => {
  const user = profile("schoolexec", "tenant-a");
  assert.throws(() => requireSchoolAccess(user, "tenant-b"), /assigned school/);
  assert.equal(requireSchoolAccess(user, "tenant-a"), "tenant-a");
});

test("tampered tenant value is rejected for school role", async () => {
  const user = profile("enrollmgr", "tenant-a");
  await assert.rejects(
    () => resolveTenantScope(user, "tenant-b"),
    /assigned school/
  );
});

test("FQ viewer is allowed to read but not modify protected school data", async () => {
  const viewer = profile("fqviewer");
  assert.equal(requireFQ(viewer).role, "fqviewer");
  assert.equal(canEdit(viewer.role), false);
  assert.equal(requireSchoolAccess(profile("schoolexec", "tenant-a"), "tenant-a"), "tenant-a");
  assert.equal(isScopeAllowed(viewer, "tenant-a"), true);
});

test("FocusQuest users can resolve all-school scope and specific valid tenants", async () => {
  const fq = profile("accountmgr");
  assert.equal(normalizeScopeSelection(fq, "all"), "all");
  assert.equal(isScopeAllowed(fq, "tenant-a"), true);
  assert.equal(isScopeAllowed(profile("schoolexec", "tenant-a"), "tenant-b"), false);
});

// The actual database check is in Supabase RLS and is not verifiable in this Node-only environment.
test("scope normalization keeps school users pinned to their own tenant", () => {
  const user = profile("auditor", "tenant-a");
  assert.equal(normalizeScopeSelection(user, "tenant-b"), "tenant-a");
  assert.equal(isScopeAllowed(user, "tenant-a"), true);
});
