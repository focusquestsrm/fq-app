import { NextResponse } from "next/server";
import { getProfile } from "@/lib/queries";
import { isFQ } from "@/lib/types";
import { parseExportFilters, getExportRows, sanitizeExportCell } from "@/lib/export-data";

export async function GET(request: Request) {
  const profile = await getProfile();
  if (!profile) return NextResponse.redirect(new URL("/login", request.url));
  if (!isFQ(profile.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const url = new URL(request.url);
  const filters = parseExportFilters(Object.fromEntries(url.searchParams.entries()), profile);
  const rows = await getExportRows(profile, filters);

  const columns = filters.fields.length ? filters.fields : ["first_name", "last_name", "program", "source", "stage", "created_at"];
  const csv = [columns.join(",")]
    .concat(rows.map((row) => columns.map((col) => {
      const value = sanitizeExportCell(row[col] ?? "");
      const text = String(value).replace(/"/g, '""');
      return `"${text}"`;
    }).join(",")))
    .join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filters.entity}-${Date.now()}.csv"`,
      "Cache-Control": "no-store, private",
    },
  });
}
