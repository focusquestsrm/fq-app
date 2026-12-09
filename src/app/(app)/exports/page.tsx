import { getProfile, getTenants, getPrograms, getLeads, getStudents } from "@/lib/queries";
import { isFQ } from "@/lib/types";
import { redirect } from "next/navigation";
import { allowedExportFields, normalizeExportFields, parseExportFilters, getExportRows } from "@/lib/export-data";

export const dynamic = "force-dynamic";

export default async function ExportsPage({ searchParams }: { searchParams: { entity?: string; tenantId?: string; program?: string; stage?: string; dateField?: string; dateFrom?: string; dateTo?: string; fields?: string | string[] } }) {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (!isFQ(profile.role)) return <div className="empty">Standalone exports are FocusQuest-only.</div>;

  const tenants = await getTenants();
  const programs = await getPrograms();
  const entity = searchParams.entity === "students" ? "students" : "leads";
  const filterState = parseExportFilters(searchParams, profile);
  const fieldList = normalizeExportFields(entity, Array.isArray(searchParams.fields)
    ? searchParams.fields
    : typeof searchParams.fields === "string"
      ? [searchParams.fields]
      : undefined);
  const rows = await getExportRows(profile, { ...filterState, entity, fields: fieldList });

  const stageSummary = searchParams.stage ? `Stage: ${searchParams.stage}` : "Any stage";
  const exportHref = (format: "csv" | "xlsx") => {
    const params = new URLSearchParams();
    params.set("entity", entity);
    params.set("tenantId", searchParams.tenantId ?? "all");
    params.set("program", searchParams.program ?? "");
    params.set("stage", searchParams.stage ?? "");
    params.set("dateField", searchParams.dateField ?? "created_at");
    params.set("dateFrom", searchParams.dateFrom ?? "");
    params.set("dateTo", searchParams.dateTo ?? "");
    for (const field of fieldList) params.append("fields", field);
    return `/api/exports/${format}?${params.toString()}`;
  };

  return (
    <>
      <div className="pagehead">
        <div className="eyebrow">Reporting</div>
        <h2>Standalone Exports</h2>
        <p>Generate a CSV or Excel export for inquiry or student records. Date filters are inclusive boundaries on the selected date field. Exports default to a minimal approved set and omit internal notes and unnecessary sensitive fields.</p>
      </div>

      <div className="card">
        <h3>Export settings</h3>
        <form className="form" method="get">
          <div className="frow f3">
            <div className="field">
              <label>Record type</label>
              <select name="entity" defaultValue={entity}>
                <option value="leads">Inquiries</option>
                <option value="students">Students</option>
              </select>
            </div>
            <div className="field">
              <label>School</label>
              <select name="tenantId" defaultValue={searchParams.tenantId ?? "all"}>
                <option value="all">All schools</option>
                {tenants.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Program</label>
              <select name="program" defaultValue={searchParams.program ?? ""}>
                <option value="">Any program</option>
                {programs.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
              </select>
            </div>
          </div>

          <div className="frow f3">
            <div className="field">
              <label>Stage</label>
              <select name="stage" defaultValue={searchParams.stage ?? ""}>
                <option value="">Any stage</option>
                <option value="1">1 - Inquiry</option>
                <option value="2">2 - Contacted</option>
                <option value="3">3 - Qualified</option>
                <option value="4">4 - Application started</option>
                <option value="5">5 - Applied</option>
                <option value="6">6 - Enrolled / pending</option>
              </select>
            </div>
            <div className="field">
              <label>Date field</label>
              <select name="dateField" defaultValue={searchParams.dateField ?? "created_at"}>
                <option value="created_at">Created date</option>
                <option value="projected_enroll_date">Projected enroll date</option>
                <option value="projected_start_date">Projected start date</option>
                <option value="start_date">Start date</option>
                <option value="end_date">End date</option>
              </select>
            </div>
            <div className="field">
              <label>From</label>
              <input type="date" name="dateFrom" defaultValue={searchParams.dateFrom ?? ""} />
            </div>
          </div>

          <div className="frow f3">
            <div className="field">
              <label>To</label>
              <input type="date" name="dateTo" defaultValue={searchParams.dateTo ?? ""} />
            </div>
            <div className="field" style={{ gridColumn: "span 2" }}>
              <label>Fields</label>
              <div className="chiprow">
                {allowedExportFields(entity).map((key) => {
                  const checked = fieldList.includes(key);
                  return (
                    <label key={key} className={"chip " + (checked ? "gold" : "gray")} style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                      <input type="checkbox" name="fields" value={key} defaultChecked={checked} />
                      {key}
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn gold" type="submit">Preview export</button>
            <a className="btn ghost" href={exportHref("csv")}>Download CSV</a>
            <a className="btn ghost" href={exportHref("xlsx")}>Download Excel</a>
          </div>
        </form>
      </div>

      <div className="card" style={{ padding: 0, overflowX: "auto" }}>
        <div style={{ padding: "16px 18px 0" }}><h3>Preview</h3></div>
        <table>
          <thead>
            <tr>
              <th>Record type</th>
              <th>School scope</th>
              <th>Program filter</th>
              <th>Stage filter</th>
              <th>Selected fields</th>
              <th className="r">Records</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><b>{entity === "students" ? "Students" : "Inquiries"}</b></td>
              <td>{searchParams.tenantId && searchParams.tenantId !== "all" ? tenants.find((t) => t.id === searchParams.tenantId)?.name ?? "—" : "All schools"}</td>
              <td>{searchParams.program || "Any program"}</td>
              <td>{stageSummary}</td>
              <td>{fieldList.join(", ") || "—"}</td>
              <td className="r mono">{rows.length}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
