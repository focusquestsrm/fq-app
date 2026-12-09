# FocusQuest Strata — Current State and Roadmap

## 1) Current-state assessment

### Confirmed capabilities and implementation evidence

The repository already contains a working multi-tenant Next.js + Supabase app whose core patterns match the product rules in [CLAUDE.md](../CLAUDE.md) and the project overview in [README.md](../README.md).

Confirmed items:

- Multi-tenant school model: tenants and profiles are stored in [supabase/schema.sql](../supabase/schema.sql). A tenant is a school/institution; every profile can carry a tenant_id.
- Role model: [src/lib/types.ts](../src/lib/types.ts) and [supabase/schema.sql](../supabase/schema.sql) define the expected role set: FocusQuest roles and school roles. The database helper functions app_is_fq(), app_can_edit(), app_can_manage_users(), and app_tenant() enforce the policy in SQL.
- Server-side auth and read scope: [src/lib/supabase/server.ts](../src/lib/supabase/server.ts) illustrates the server-side Supabase client using the user cookie session. [src/lib/queries.ts](../src/lib/queries.ts) centralizes scope selection for getScope(), getPrograms(), getStudents(), getLeads(), and config reads.
- Shared school scope: [src/app/(app)/layout.tsx](../src/app/(app)/layout.tsx) and [src/components/ScopePicker.tsx](../src/components/ScopePicker.tsx) show the all-schools vs. single-school selection flow. School users are pinned to their tenant; FocusQuest users may switch via the scope cookie.
- Program/student domain: [supabase/schema.sql](../supabase/schema.sql) and [src/app/(app)/students/actions.ts](../src/app/(app)/students/actions.ts) show a tenant-bound catalog and student records with program/provider metadata.
- Intake/importer: [src/app/(app)/intake/actions.ts](../src/app/(app)/intake/actions.ts) and [src/lib/intake.ts](../src/lib/intake.ts) confirm an importer that accepts .xlsx/.csv input, normalizes headers, saves reusable mapping profiles, enforces mandatory status and product mapping before import, and deduplicates within a tenant by email and phone.
- Revenue model: [supabase/schema.sql](../supabase/schema.sql) and [src/lib/types.ts](../src/lib/types.ts) confirm the split policy: revenue splits live on providers, not tenants. The app uses provider_share / school_share / fq_share and computes school/provider/FQ portions when a program or student is associated with a provider.
- Costs & profitability: [src/app/(app)/costs/page.tsx](../src/app/(app)/costs/page.tsx) confirms FocusQuest cost line items are stored in fq_costs and the page calculates FQ profitability from all-school data. This matches the design intent in the product note: aggregate FQ revenue/cost statistics are intentionally org-wide, but the scope should be explicit to the user.
- Role and permissions enforcement: [src/app/(app)/users/actions.ts](../src/app/(app)/users/actions.ts) contains server-side guardrails that reject unauthorized assignment and ensure school admins can only manage their own school’s school-level users. The SQL policies in [supabase/schema.sql](../supabase/schema.sql) back this with RLS.

### Confirmed gaps, risks, and risks requiring clarification

- BSC programs are not fully mapped to confirmed external records. The repo includes a program catalog, but no confirmed BSC external IDs or approved active list are in the repository. This must remain unassumed.
- Imported draft state is preserved by design, and the existing draft import with unmapped statuses/products remains a valid state to keep until approved. This work should preserve it.
- The lead-to-student relationship is not yet modeled as a dedicated separate table in the schema; rather, leads and students are currently separate tenant-scoped records with related fields and stage values. The repo does not yet document a formal person/inquiry/application/enrollment model beyond the current records.
- The Costs & Profit page currently calculates FQ totals across all schools when an FQ user is viewing that page, and the label says “FQ share, all schools,” which is explicit but not necessarily obvious to users. That is a confirmed design choice, not a hidden bug.
- The app currently has a placeholder AI tab in the dashboard and no confirmed AI data pipeline. The project guidance explicitly says to keep new AI functionality outside this milestone.
- The current importer is a shared-upload foundation, not a live direct webhook. The repo does not have a direct VentureFlo integration contract or credentials in place, which matches the requirement to avoid inventing non-existent endpoints or payloads.
- The “all schools” scope and the client-view mode rely on cookies and application logic; the crucial authority is still the database. This is acceptable if the relevant queries remain server-side and RLS-enforced.

### Distinction between confirmed facts and assumptions

Confirmed findings:

- The app is a working Next.js + Supabase multi-tenant enrollment platform.
- The repository includes tenant and role-based authorization enforced via RLS and server-side checks.
- The importer handles draft batches and saved profiles for CSV/XLSX uploads.
- Provider revenue splits are stored on providers and used in calculations.
- School users are scoped to their tenant and FQ users can view all schools in aggregate.

Assumptions/documents still pending from school or external teams:

- Exact BSC approved program list and external IDs.
- Exact VentureFlo field mapping and webhook payload contract.
- Any direct relationship between leads and student records beyond the current separate records model.
- Permissions around external partner access and any school IT connection details.

## 2) Confirmed vs. proposed tenant and role-access matrix

### Confirmed role permissions in the repository

| Role | Access surface | Evidence | Status |
| --- | --- | --- | --- |
| superadmin | All tenants, org-wide configuration, all schools | [supabase/schema.sql](../supabase/schema.sql), [src/lib/types.ts](../src/lib/types.ts) | Confirmed |
| accountmgr | All tenant data and user assignment | [supabase/schema.sql](../supabase/schema.sql), [src/app/(app)/users/actions.ts](../src/app/(app)/users/actions.ts) | Confirmed |
| finance | FQ org-wide financial data and reports | [supabase/schema.sql](../supabase/schema.sql), [src/app/(app)/costs/page.tsx](../src/app/(app)/costs/page.tsx) | Confirmed |
| fqviewer | FQ org-wide read-only | [supabase/schema.sql](../supabase/schema.sql), [src/app/(app)/intake/page.tsx](../src/app/(app)/intake/page.tsx) | Confirmed |
| schoolexec | One tenant only | [supabase/schema.sql](../supabase/schema.sql), [src/lib/access.ts](../src/lib/access.ts) | Confirmed |
| enrollmgr | One tenant only | [supabase/schema.sql](../supabase/schema.sql), [src/app/(app)/students/actions.ts](../src/app/(app)/students/actions.ts) | Confirmed |
| auditor | One tenant only | [supabase/schema.sql](../supabase/schema.sql) | Confirmed |
| coach | School-scoped success tools | [supabase/schema.sql](../supabase/schema.sql) | Confirmed in schema, follow-up UI depends on page implementation |
| provider | Not yet proven as securely assignment-based in the repository | No table or policy evidence in the repo yet | Proposed / not proven |

### Proposed permissions still pending evidence or product approval

| Capability | Proposed rule | Why it remains pending |
| --- | --- | --- |
| Provider assignment-based access | Provider users access only assigned records or partner-owned records | The repo does not yet show a provider assignment table, policy, or assignment tests proving this behavior |
| External partner data exchange | Partner access is limited to approved records only | No external integration contract or partner permission model is in the repo |
| School-specific record rescoping beyond tenant scope | School roles should stay pinned to their home tenant | This is enforced in the schema and helper logic, but not every page has explicit checks validated in tests |

Important rule: never trust the client-selected school ID. The database and server-side session must be the source of truth, and the provider access model must remain unclaimed unless the implementation and tests demonstrate it.

## 3) Existing vs. proposed data fields for the shared intake contract

Existing confirmed fields in the repo:

- Tenant, source system, source, file_name, created_at, status, created_by, created_by_name.
- Lead fields: first_name, last_name, email, phone, program, source, disposition, stage, raw_status, notes, lead_owner, projected_enroll_date, projected_start_date, created_at.
- Program reference fields: the model has a program string and imported program_map plus provider name.
- Student fields: first_name, last_name, program, provider, cost, stage, payment, collected, start_date, end_date.
- Import/delivery provenance: import_batches includes profile_id, headers, rows, column_map, status_map, program_map, status, inserted, updated, flagged.

Proposed foundational fields for future shared intake contract:

- Tenant, source system, external inquiry ID, source submission timestamp.
- Person fields: first_name, middle_name, last_name, preferred name, email, phone, split address, city, state, ZIP, country.
- Program reference: external_program_id, program_name, provider_name, provider_external_id, catalog_program_id.
- Education context: highest_ed_level, institution_name, graduation_year, military_affiliation, military_branch, veteran_status.
- Campaign metadata: source_url, campaign_name, campaign_medium, campaign_content, utm_source, utm_medium, utm_campaign, tags.
- Consent and disclosures: consent_status, consent_timestamp, disclosure_version, disclosure_text_hash, evidence_reference.
- Disposition and stage: original_partner_disposition, mapped_strata_stage, assigned_owner, notes, lead_score, processed_at, last_activity_at.
- Intake provenance: ingestion_method, delivery_source, external_batch_id, processing_result, duplicate_of_inquiry_id, matched_person_id, created_by, import_profile_id.

How the app should model the relationship:

- Person: canonical identity record, with stable personal details and contact data.
- Inquiry: source-specific record attached to a person and a school; preserves the original external submission and source metadata.
- Application or enrollment: outcome record tied to a person and a program, separate from the inquiry and not overwritten by intake updates.
- Student record: enrollment or current student state after accepted enrollment; it is distinct from lead or inquiry data.

The current repo historically keeps leads and students as separate records. This is acceptable for the first milestone, but the shared intake contract should explicitly preserve separate inquiries and enrollments.

## 4) Prioritized milestones and acceptance criteria

### Milestone 0 — current-state assessment and policy alignment

Acceptance criteria:

- Assessment document created and distinguishes confirmed findings from assumptions.
- Current architecture, auth enforcement, database RLS, and importer flow are documented with repository evidence.
- Scope and KPI reporting model are explained; FQ all-school cost view is explicitly identified.

### Milestone 1 — professional UI + access foundation (this milestone)

Acceptance criteria:

- Existing UI remains consistent with the approved brand and card/form conventions.
- Scope and reporting labels make it clear when the view is all-schools versus one-school.
- Server-side and database-layer tenant enforcement remains source-of-truth and is documented.
- No client-driven school id is used for authorization.
- Additive-only or non-destructive changes are used where possible.

### Milestone 2 — BSC intake foundation

Acceptance criteria:

- Shared intake data contract is documented with proposed fields, matching behavior, and dedupe strategy.
- BSC CSV/XLSX intake uses the same validation and duplicate-prevention rules as future webhook intake.
- Existing draft import with unmapped statuses/products remains intact.
- Matching rules are explicit about missing identifiers, conflicting updates, and duplicate detection across systems.

### Milestone 3 — live intake and workflow integration

Acceptance criteria:

- A webhook or API connection is added only when the external contract is confirmed.
- Validation and matching logic is reused across upload and direct integration paths.
- No duplicate inquiries are created across webhook + manual upload sources.

## 5) Dependencies awaiting school, partner, or external teams

- Mariano/Tina: VentureFlo product and webhook/API contract and external ID mapping requirements.
- MedCerts: connection contract, status values, product IDs, and partner integration rules if they are to be supported.
- School IT / SIS teams: external IDs, program roster, identity/email infrastructure, and any LMS or student record feed requirements.
- BSC program roster: approved list and external IDs remain pending and cannot be invented.

## 6) Recommended next milestone for BSC file intake

The next concrete change should be to finalize and implement a BSC-specific intake mapping flow that:

1. keeps the existing draft import state intact,
2. captures the approved program list and external identifiers only once they are confirmed,
3. validates all required fields and status mappings before import,
4. uses a tenant-scoped dedupe strategy (email + phone + external facade) for sources that may overlap,
5. preserves a clear separation between inquiry and enrollment records.

This milestone should not create a live webhook, fabricate unavailable fields, or rewrite the importer wholesale.
