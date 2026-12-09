import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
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

  const worksheet = XLSX.utils.json_to_sheet(
    rows.map((row) => {
      const out: Record<string, string> = {};
      for (const col of columns) out[col] = sanitizeExportCell(row[col] ?? "");
      return out;
    }),
    { header: columns }
  );

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Export");
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filters.entity}-${Date.now()}.xlsx"`,
      "Cache-Control": "no-store, private",
    },
  });
}
