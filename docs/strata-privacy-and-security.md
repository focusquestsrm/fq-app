# FocusQuest Strata privacy and security assessment

## Scope and method

This document summarizes the repository’s current privacy and security posture for the Strata app as it exists in this milestone. It does not claim FERPA, TX-RAMP, or other certifications; the codebase shows product-level access controls and a data model intended for school and FocusQuest use, but no evidence here demonstrates an external compliance audit or certification.

## Confirmed privacy baseline in the repository

- School isolation is enforced by tenant-scoped SQL policies in [supabase/schema.sql](../supabase/schema.sql).
- Server-side access checks and UI scope helpers rely on the authenticated user, profile row, and tenant membership rather than browser input. See [src/lib/access.ts](../src/lib/access.ts), [src/lib/queries.ts](../src/lib/queries.ts), and [src/app/(app)/schools/actions.ts](../src/app/(app)/schools/actions.ts).
- The app uses the Supabase session cookie to run server-side queries under the user’s auth context; this is the standard pattern in the project.
- Sensitive files are handled as part of the importer workflow and remain within the app’s controlled upload flow, with no evidence of direct external data sharing in this repo.

## Data minimization and purpose limitation

Current repo status:

- The app stores the fields already present in the schema and forms: names, contact details, academic/program details, lead disposition, cost data, and provider/revenue information.
- No evidence in the repo supports collecting additional sensitive fields beyond the currently modeled data, and the project guidance explicitly says to keep fields outside the shared intake contract unless the purpose is confirmed.
- The assessment should continue treating inquiries, applications, and enrollments as distinct records rather than collapsing them into a single student identity blob.

Confirmed safe practice in this milestone:

- Keep export defaults restricted to intended record fields and avoid copying internal notes, detailed PII, or financial data unless the user has explicitly chosen that export.
- Keep generated exports private to the server/session and do not claim that files are delivered externally without a separate submission or notification flow.

## Role-based PII access

The repository documents a role model that distinguishes FocusQuest roles from school-scoped roles. The schema includes row-level policies that let FQ users see all schools and school roles see only their tenant.

Observed strengths:

- FQ roles define cross-school visibility; school roles are tenant-pinned.
- Read-only roles are treated differently from write-capable roles in the schema and helper logic.
- User management and config editing are limited to approved FQ or school-admin paths.

Remaining gaps:

- The app does not yet document a formal least-privilege matrix for every user-facing record type (leads, students, documents, exports, import history, and audit logs).
- No dedicated audit log table or retention policy is implemented in the codebase yet.

## Private uploads and secrets

Current repo status:

- The importer accepts uploaded files and stores the parsed content in rows within the app’s import flow; the implementation is not a public file-share service.
- No secret management or rotation guidance is documented here beyond the existing Supabase environment setup in [README.md](../README.md).

Safe practice for this milestone:

- Do not store raw credentials or API tokens in app data tables.
- Keep environment variables in local .env files only for development.
- Avoid logging PII, file contents, or email addresses in server logs.

## Logs, audit history, and retention

Confirmed gaps:

- There is no implemented audit log for who opened, edited, exported, or deleted inquiry records.
- There is no retention policy or deletion workflow for uploaded files, export artifacts, or historical imports documented in the repo.
- The project does not currently support a formal records-deletion schedule or legal hold flow.

Recommended milestone policy:

- Record export activity at a summary level only (count, date, actor role, tenant scope, export type), not raw PII.
- Retain export metadata only as long as it is operationally useful and consistent with policy approval.
- Keep confidential artifacts in a private place and never expose them in a public URL or client-view resource.

## Data sharing and approved transfers

The project explicitly states that school SIS, identity/email, and LMS administration remain with the school, and Strata is responsible only for the FocusQuest side of approved exchanges. This is a good boundary, but it is not a compliance certification.

- approved sharing remains a product and school-policy decision.
- any direct external data exchange must be documented with an approved scope, source, destination, and retention rule.
- no live VentureFlo or MedCerts integration is implemented in this repo.

## Pending decisions to resolve outside this milestone

- Formal data retention/deletion policy.
- Explicit list of fields considered sensitive enough to require higher-privilege access.
- Export delivery workflow and acknowledgment requirements.
- Partner-specific sharing agreements and approval process.
- Compliance program scope for FERPA/TX-RAMP and any external audit evidence.

## Minimum safe posture for this milestone

This milestone keeps the app on a safe baseline by:

- preserving tenant-limited access enforced in SQL and server logic,
- avoiding direct external integrations that could bypass controls,
- keeping exports restricted to existing approved fields and safe spreadsheet formatting,
- not claiming a compliance certification, and
- documenting that pending privacy decisions remain open.
