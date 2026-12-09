import { createClient } from "./supabase/server";
import type { Profile } from "./types";
import { isFQ } from "./types";

export type ExportEntity = "leads" | "students";

export const EXPORT_FIELD_LABELS: Record<ExportEntity, Record<string, string>> = {
  leads: {
    first_name: "First name",
    last_name: "Last name",
    email: "Email",
    phone: "Phone",
    program: "Program",
    source: "Source",
    stage: "Stage",
    disposition: "Disposition",
    lead_owner: "Assigned owner",
    projected_enroll_date: "Projected enroll date",
    projected_start_date: "Projected start date",
    created_at: "Created date",
  },
  students: {
    first_name: "First name",
    last_name: "Last name",
    program: "Program",
    provider: "Provider",
    stage: "Stage",
    payment: "Payment source",
    collected: "Collected",
    start_date: "Start date",
    end_date: "Expected end",
    cost: "Program cost",
    created_at: "Created date",
  },
};

export const DEFAULT_EXPORT_FIELDS: Record<ExportEntity, string[]> = {
  leads: ["first_name", "last_name", "program", "source", "stage", "disposition", "lead_owner", "created_at"],
  students: ["first_name", "last_name", "program", "provider", "stage", "payment", "collected", "start_date", "end_date"],
};

export function allowedExportFields(entity: ExportEntity): string[] {
  return Object.keys(EXPORT_FIELD_LABELS[entity]);
}

export function normalizeExportFields(entity: ExportEntity, values: string[] | undefined): string[] {
  const allowed = allowedExportFields(entity);
  const seen = new Set<string>();
  for (const value of values || []) {
    if (allowed.includes(value) && !seen.has(value)) seen.add(value);
  }
  if (seen.size === 0) return [...DEFAULT_EXPORT_FIELDS[entity]];
  return [...seen];
}

export type ExportFilterState = {
  entity: ExportEntity;
  tenantId: string | null;
  program: string;
  stage: string;
  dateField: string;
  dateFrom: string;
  dateTo: string;
  fields: string[];
};

export function parseExportFilters(
  params: Record<string, string | string[] | undefined>,
  profile: Profile,
): ExportFilterState {
  const entity = (params.entity === "students" ? "students" : "leads") as ExportEntity;
  const requestedTenant = typeof params.tenantId === "string" ? params.tenantId : null;
  const tenantId = !isFQ(profile.role)
    ? profile.tenant_id ?? null
    : requestedTenant && requestedTenant !== "all" ? requestedTenant : (profile.tenant_id ?? null);

  const rawFields = Array.isArray(params.fields) ? params.fields : typeof params.fields === "string" ? [params.fields] : [];
  const fields = normalizeExportFields(entity, rawFields);

  return {
    entity,
    tenantId,
    program: typeof params.program === "string" ? params.program.trim() : "",
    stage: typeof params.stage === "string" ? params.stage : "",
    dateField: typeof params.dateField === "string" ? params.dateField : "created_at",
    dateFrom: typeof params.dateFrom === "string" ? params.dateFrom : "",
    dateTo: typeof params.dateTo === "string" ? params.dateTo : "",
    fields,
  };
}

function matchesDate(value: unknown, dateField: string, dateFrom: string, dateTo: string): boolean {
  const raw = String(value ?? "").trim();
  if (!raw) return true;
  if (dateField === "created_at" || dateField === "start_date" || dateField === "projected_start_date" || dateField === "projected_enroll_date" || dateField === "end_date") {
    const iso = raw.includes("T") ? raw : raw + "T00:00:00";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return true;
    if (dateFrom && new Date(dateFrom) > date) return false;
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      if (date > end) return false;
    }
    return true;
  }
  return true;
}

export async function getExportRows(profile: Profile, filters: ExportFilterState): Promise<Record<string, string>[]> {
  const supabase = createClient();
  let query = supabase.from(filters.entity).select("*");
  if (filters.tenantId) query = query.eq("tenant_id", filters.tenantId);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const rows = (data as Record<string, unknown>[] | null) ?? [];

  return rows
    .filter((row) => {
      if (filters.program && !String(row.program ?? "").toLowerCase().includes(filters.program.toLowerCase())) return false;
      if (filters.stage && String(row.stage ?? "") !== filters.stage) return false;
      if (filters.dateField && (filters.dateFrom || filters.dateTo)) {
        if (!matchesDate(row[filters.dateField], filters.dateField, filters.dateFrom, filters.dateTo)) return false;
      }
      return true;
    })
    .map((row) => {
      const out: Record<string, string> = {};
      for (const field of filters.fields) {
        const raw = row[field];
        out[field] = raw == null ? "" : String(raw).trim();
      }
      return out;
    });
}

export function sanitizeExportCell(value: string | number | null | undefined): string {
  const text = String(value ?? "").trim();
  if (!text) return "";
  const trimmed = text.replace(/\r\n/g, " ").replace(/\n/g, " ").replace(/[\t]+/g, " ");
  if (/^[=\-+@]/.test(trimmed)) return "'" + trimmed;
  return trimmed;
}
