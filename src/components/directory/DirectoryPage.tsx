import { Suspense } from "react";

import { DirectoryCard } from "@/components/directory/DirectoryCard";
import Link from "@/components/ui/Link";
import { Container } from "@/components/ui/Container";
import { FilterTabs } from "@/components/ui/FilterTabs";
import { PageIntro } from "@/components/ui/PageIntro";
import type { Directory } from "@/lib/api/types";
import { firstParam, pageHref, type SearchParams } from "@/lib/url";

interface DirectoryPageProps {
  title: string;
  description: string;
  /** Route the cards link under, e.g. "/series". */
  basePath: string;
  load: () => Promise<Directory>;
  searchParams: Promise<SearchParams>;
  /** Adds a name search over every group, e.g. "Search competitions". */
  searchLabel?: string;
}

async function DirectoryBody({ basePath, load, searchParams, searchLabel }: Omit<DirectoryPageProps, "title" | "description">) {
  const [directory, params] = await Promise.all([load(), searchParams]);
  const requested = firstParam(params.group);
  const query = searchLabel ? (firstParam(params.q) ?? "").trim().slice(0, 80) : "";
  const active = directory.groups.find((group) => group.slug === requested)?.slug ?? directory.groups[0]?.slug;
  // A search looks through every group; without one the active group's tab decides.
  const items = query
    ? directory.items.filter((entry) => entry.name.toLowerCase().includes(query.toLowerCase()))
    : directory.items.filter((entry) => entry.group === active);
  const groupNames = new Map(directory.groups.map((group) => [group.slug, group.name]));

  return (
    <Container className="pb-16">
      {searchLabel && (
        <form action={basePath} method="get" role="search" className="flex gap-3 pt-6">
          <input
            type="search"
            name="q"
            defaultValue={query}
            maxLength={80}
            placeholder={searchLabel}
            aria-label={searchLabel}
            className="min-h-11 min-w-0 flex-1 rounded-[4px] border border-[#d4d4d8] bg-white px-4 text-sm text-[#09090b] placeholder:text-[#71717b]"
          />
          <button
            type="submit"
            className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[4px] bg-[#111111] px-5 text-sm font-semibold text-white transition-[filter] hover:brightness-125"
          >
            Search
          </button>
        </form>
      )}

      {query ? (
        <p className="py-6 text-sm leading-5 text-[#52525c]">
          {items.length === 0 ? "No competition matches" : `${items.length} ${items.length === 1 ? "competition matches" : "competitions match"}`} “{query}”.{" "}
          <Link href={basePath} className="font-semibold text-[#09090b] underline">
            Show all competitions
          </Link>
        </p>
      ) : (
        <FilterTabs
          className="py-6"
          label="Filter"
          tabs={directory.groups.map((group, index) => ({
            label: group.name,
            active: group.slug === active,
            href: pageHref(params, { group: index === 0 ? null : group.slug }, undefined, basePath),
          }))}
        />
      )}

      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((entry) => (
          <li key={`${entry.group}-${entry.slug}`}>
            <DirectoryCard entry={entry} basePath={basePath} />
            {query && groupNames.get(entry.group) && <p className="pt-2 text-xs leading-4 text-[#71717b]">{groupNames.get(entry.group)}</p>}
          </li>
        ))}
      </ul>

      {items.length === 0 && !query && (
        <p className="mt-6 rounded-[4px] border border-[#e4e4e7] bg-white px-5 py-14 text-center text-sm text-[#71717b]">
          Nothing to show here yet.
        </p>
      )}
    </Container>
  );
}

/** Shared layout of the Series & Tournaments and Teams directories. */
export function DirectoryPage({ title, description, ...body }: DirectoryPageProps) {
  return (
    <>
      <PageIntro title={title} description={description} />
      <Suspense fallback={<div role="status" aria-label="Loading" className="min-h-[520px]" />}>
        <DirectoryBody {...body} />
      </Suspense>
    </>
  );
}
