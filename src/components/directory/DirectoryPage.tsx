import { Suspense } from "react";

import { DirectoryCard } from "@/components/directory/DirectoryCard";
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
}

async function DirectoryBody({ basePath, load, searchParams }: Omit<DirectoryPageProps, "title" | "description">) {
  const [directory, params] = await Promise.all([load(), searchParams]);
  const requested = firstParam(params.group);
  const active = directory.groups.find((group) => group.slug === requested)?.slug ?? directory.groups[0]?.slug;
  const items = directory.items.filter((entry) => entry.group === active);

  return (
    <Container className="pb-16">
      <FilterTabs
        className="py-6"
        label="Filter"
        tabs={directory.groups.map((group, index) => ({
          label: group.name,
          active: group.slug === active,
          href: pageHref(params, { group: index === 0 ? null : group.slug }, undefined, basePath),
        }))}
      />

      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((entry) => (
          <li key={`${entry.group}-${entry.slug}`}>
            <DirectoryCard entry={entry} basePath={basePath} />
          </li>
        ))}
      </ul>

      {items.length === 0 && (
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
