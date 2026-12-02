import { listRecords } from "@/lib/admin/data";
import { isResourceKey, resources } from "@/lib/admin/resources";

/** An upper limit on the pages read for one download. */
const MAX_PAGES = 1000;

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

  // Every page of the list, not only the first one.
  const first = await listRecords(resource, { tab: "all", page: 1 });
  const records = [...first.records];

  for (let page = 2; records.length < first.total && page <= MAX_PAGES; page++) {
    const next = await listRecords(resource, { tab: "all", page });

    if (next.records.length === 0) {
      break;
    }

    records.push(...next.records);
  }

  const staff = resource === "staff";
  const header = resources[resource].columns ?? ["Name / Title", "Category / Email", "Owner / Scope", "Status", "Updated"];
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
