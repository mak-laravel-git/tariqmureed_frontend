import Image from "next/image";
import Link from "next/link";

import { canDeleteStaff, deleteStaffQuestion } from "@/lib/admin/access";
import { PER_PAGE } from "@/lib/admin/data";
import { resources, statusTabs } from "@/lib/admin/resources";
import type { AdminRecord, AdminUser, ResourceKey, StatusTab } from "@/lib/admin/types";
import { cn } from "@/lib/cn";
import { pageHref, type SearchParams } from "@/lib/url";

import { CountryName } from "@/components/ui/CountryName";

import { PrimaryLink, SecondaryLink, StatusBadge } from "./AdminUi";
import { DeleteRecordButton } from "./DeleteRecordButton";
import { AdminIcon } from "./icons";
import { StaffQrButton } from "./StaffQrButton";

interface ResourceTableProps {
  resource: ResourceKey;
  records: AdminRecord[];
  total: number;
  tab: StatusTab;
  query?: string;
  page: number;
  params: SearchParams;
  /** The signed-in account, for the staff list: it decides who gets a Delete action. */
  user?: AdminUser | null;
}

/** Lists that show a small picture beside each name. */
const thumbnailResources: ResourceKey[] = ["content", "categories", "authors", "staff"];

/** The record's picture, or its first letter on a grey tile while it has none. */
function Thumbnail({ src, name }: { src?: string | null; name: string }) {
  return (
    <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-surface text-xs font-bold text-charade">
      {src ? <Image src={src} alt="" fill unoptimized sizes="40px" className="object-cover" /> : name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

const headings = ["Name / Title", "Category / Email", "Owner / Scope", "Status", "Updated", "Actions"];

/** The series list is filtered by what visitors see, so its tabs say so; every other module keeps the common tabs. */
const seriesTabs: { key: StatusTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Shown on website" },
  { key: "archived", label: "Hidden" },
];

function tabsFor(resource: ResourceKey): { key: StatusTab; label: string }[] {
  return resource === "series" ? seriesTabs : statusTabs;
}

/** Filterable, paginated table shared by every admin module. */
export function ResourceTable({ resource, records, total, tab, query, page, params, user }: ResourceTableProps) {
  const config = resources[resource];
  const base = `/admin/${resource}`;
  const lastPage = Math.max(1, Math.ceil(total / PER_PAGE));
  const hasThumbnails = thumbnailResources.includes(resource);
  // The staff list has two columns of its own: Employee ID and phone.
  const isStaff = resource === "staff";

  return (
    <>
      <div className="rounded-lg border border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3.5">
          <nav aria-label="Status filter" className="flex flex-wrap gap-1">
            {tabsFor(resource).map((entry) => (
              <Link
                key={entry.key}
                href={pageHref(params, { tab: entry.key === "all" ? null : entry.key, page: null }, undefined, base)}
                aria-current={entry.key === tab ? "page" : undefined}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs leading-4 font-medium transition-colors",
                  entry.key === tab ? "bg-[#fff2c2] text-ink" : "text-[#4b5260] hover:bg-surface",
                )}
              >
                {entry.label}
              </Link>
            ))}
          </nav>

          <form action={base} className="w-full sm:w-auto">
            {tab !== "all" && <input type="hidden" name="tab" value={tab} />}
            <label className="relative flex items-center">
              <span className="sr-only">Filter records</span>
              <AdminIcon name="search" width={14} height={14} className="absolute left-3 text-muted" />
              <input
                name="q"
                defaultValue={query}
                placeholder="Filter records..."
                className="h-9 w-full rounded-md border border-line bg-surface pr-3 pl-9 text-xs text-ink outline-none placeholder:text-muted focus-visible:border-ink sm:w-[220px]"
              />
            </label>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className={cn("w-full border-collapse text-left", isStaff ? "min-w-[960px]" : "min-w-[720px]")}>
            <caption className="sr-only">{config.label}</caption>
            <thead>
              <tr className="bg-surface text-[10.5px] leading-4 font-bold tracking-[0.08em] text-charade uppercase">
                {(config.columns ? [...config.columns, "Actions"] : headings).map((heading) => (
                  <th key={heading} scope="col" className="px-4 py-3 font-bold first:pl-5">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record.id} className="border-t border-line text-[13px] leading-5 text-charade">
                  <th scope="row" className="px-4 py-3.5 pl-5 font-semibold text-ink">
                    <span className="flex items-center gap-3">
                      {hasThumbnails && <Thumbnail src={record.thumbnail} name={record.title} />}
                      {resource === "categories" ? <CountryName name={record.title} /> : record.title}
                    </span>
                  </th>
                  {isStaff && <td className="px-4 py-3.5 whitespace-nowrap tabular-nums">{record.employeeId ?? "—"}</td>}
                  <td className="px-4 py-3.5">{record.subtitle}</td>
                  {isStaff && <td className="px-4 py-3.5 whitespace-nowrap">{record.phone ?? "—"}</td>}
                  <td className="px-4 py-3.5">{record.owner}</td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={record.status} />
                  </td>
                  <td className="px-4 py-3.5">{record.updatedAt}</td>
                  <td className="px-4 py-3.5">
                    <span className="flex gap-3 text-xs font-medium text-ink">
                      <Link href={`${base}/${record.id}`} className="hover:underline">
                        View
                      </Link>
                      {!config.readOnly && (
                        <Link href={`${base}/${record.id}/edit`} className="hover:underline">
                          Edit
                        </Link>
                      )}
                      {isStaff && <StaffQrButton id={record.id} name={record.title} />}
                      {isStaff && canDeleteStaff(user ?? null, record) && (
                        <DeleteRecordButton resource={resource} id={record.id} question={deleteStaffQuestion(record)} compact />
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {records.length === 0 && <p className="border-t border-line px-5 py-12 text-center text-sm text-muted">No records match this view.</p>}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5 text-xs text-charade">
          <p>
            Showing {records.length} record{records.length === 1 ? "" : "s"}
            {total > records.length ? ` of ${total}` : ""}
          </p>
          <nav aria-label="Pagination" className="flex items-center gap-1.5">
            {page > 1 ? (
              <Link href={pageHref(params, { page: String(page - 1) }, undefined, base)} className="rounded-md border border-line px-3 py-1.5 hover:border-ink">
                Previous
              </Link>
            ) : (
              <span className="rounded-md border border-line px-3 py-1.5 text-[#b4b9c1]">Previous</span>
            )}
            <span className="rounded-md border border-gold bg-[#fff2c2] px-2.5 py-1.5 font-semibold text-ink">{page}</span>
            {page < lastPage ? (
              <Link href={pageHref(params, { page: String(page + 1) }, undefined, base)} className="rounded-md border border-line px-3 py-1.5 hover:border-ink">
                Next
              </Link>
            ) : (
              <span className="rounded-md border border-line px-3 py-1.5 text-[#b4b9c1]">Next</span>
            )}
          </nav>
        </div>
      </div>
    </>
  );
}

/** Header actions: CSV export and "Add new". */
export function ResourceActions({ resource }: { resource: ResourceKey }) {
  const config = resources[resource];

  return (
    <>
      <SecondaryLink href={`/admin/export/${resource}`} prefetch={false}>
        Export
      </SecondaryLink>
      {resource === "series" && (
        <PrimaryLink href="/admin/series/arrange">
          <AdminIcon name="sliders" width={14} height={14} />
          Arrange series strip
        </PrimaryLink>
      )}
      {resource === "advertisements" && (
        <SecondaryLink href="/admin/advertisements/performance">
          <AdminIcon name="pulse" width={14} height={14} />
          Ad performance
        </SecondaryLink>
      )}
      {!config.readOnly && (
        <PrimaryLink href={`/admin/${resource}/new`}>
          <AdminIcon name="plus" width={14} height={14} />
          Add new
        </PrimaryLink>
      )}
    </>
  );
}
