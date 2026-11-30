import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Container } from "@/components/ui/Container";
import { getStaffProfile } from "@/lib/api/endpoints";

/** Reached by scanning a staff member's QR code only: kept out of search engines. */
export const metadata: Metadata = {
  title: "Staff profile",
  robots: { index: false, follow: false },
};

async function Profile({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const staff = await getStaffProfile(token);

  if (!staff) {
    notFound();
  }

  if (staff === "unavailable") {
    return (
      <p className="rounded-[4px] border border-[#e4e4e7] bg-white px-5 py-14 text-center text-sm text-muted">
        This profile is not available right now. Please try again in a moment.
      </p>
    );
  }

  return (
    <article className="overflow-hidden rounded-lg border border-line bg-white text-center">
      <div className="h-24 bg-brand" />
      <div className="px-6 pb-8">
        <div className="relative mx-auto -mt-16 flex size-32 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-surface text-4xl font-bold text-charade">
          {staff.image ? (
            <Image src={staff.image} alt={staff.name} title={staff.name} fill unoptimized sizes="128px" className="object-cover" />
          ) : (
            <span aria-hidden="true">{staff.name.trim().charAt(0).toUpperCase()}</span>
          )}
        </div>

        <h1 className="mt-4 text-2xl leading-8 font-bold break-words text-ink">{staff.name}</h1>

        {staff.employeeId && (
          <dl className="mx-auto mt-5 inline-block rounded-[4px] border border-line bg-surface px-5 py-2.5">
            <dt className="text-[11px] leading-4 font-bold tracking-[1.2px] text-muted uppercase">Employee ID</dt>
            <dd className="mt-0.5 text-lg leading-6 font-bold text-ink tabular-nums">{staff.employeeId}</dd>
          </dl>
        )}

        {(staff.email || staff.phone) && (
          <dl className="mt-6 flex flex-col gap-3 border-t border-line pt-5 text-sm leading-5">
            {staff.email && (
              <div>
                <dt className="text-[11px] leading-4 font-bold tracking-[1.2px] text-muted uppercase">Email</dt>
                <dd className="mt-0.5 break-all">
                  <a href={`mailto:${staff.email}`} title={`Email ${staff.name}`} className="font-semibold text-ink hover:underline">
                    {staff.email}
                  </a>
                </dd>
              </div>
            )}
            {/* Only part of the number arrives, so it is not a link to call. */}
            {staff.phone && (
              <div>
                <dt className="text-[11px] leading-4 font-bold tracking-[1.2px] text-muted uppercase">Phone</dt>
                <dd className="mt-0.5 font-semibold text-ink tabular-nums">{staff.phone}</dd>
              </div>
            )}
          </dl>
        )}

        {staff.bio && <p className="mt-6 border-t border-line pt-5 text-sm leading-6 whitespace-pre-line text-charade">{staff.bio}</p>}

        <p className="mt-6 text-xs leading-4 text-muted">TMN Sport staff member</p>
      </div>
    </article>
  );
}

export default function StaffProfilePage(props: PageProps<"/staff/[token]">) {
  return (
    <Container className="py-12">
      <div className="mx-auto max-w-[480px]">
        <Suspense fallback={<div role="status" aria-label="Loading profile" className="min-h-[480px]" />}>
          <Profile params={props.params} />
        </Suspense>
      </div>
    </Container>
  );
}
