import { listRecords } from "@/lib/admin/data";
import { isResourceKey, resources } from "@/lib/admin/resources";

function csvCell(value: string): string {
  // Quote every cell and neutralise spreadsheet formula injection.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** CSV download of every record in a module (GET /admin/export/{resource}). */
export async function GET(_request: Request, context: RouteContext<"/admin/export/[resource]">) {
  const { resource } = await context.params;

  if (!isResourceKey(resource)) {
    return new Response("Not found", { status: 404 });
  }

  const { records } = await listRecords(resource, { tab: "all", page: 1 });
  const staff = resource === "staff";
  const header = staff
    ? ["Name", "Employee ID", "Email", "Phone", "Role", "Status", "Updated"]
    : ["Name / Title", "Category / Email", "Owner / Scope", "Status", "Updated"];
  const lines = [
    header,
    ...records.map((record) =>
      staff
        ? [record.title, record.employeeId ?? "", record.subtitle, record.phone ?? "", record.owner, record.status, record.updatedAt]
        : [record.title, record.subtitle, record.owner, record.status, record.updatedAt],
    ),
  ];

  return new Response(`${lines.map((line) => line.map(csvCell).join(",")).join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${resources[resource].key}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
