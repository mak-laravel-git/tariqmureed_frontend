import type { Metadata } from "next";
import { connection } from "next/server";

import { PageHeader } from "@/components/admin/AdminUi";
import { MailSettingsForm } from "@/components/admin/MailSettingsForm";
import { getMailSettings } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Email / SMTP" };

/** Private, request-time page: allowed to block during navigation. */
export const instant = false;

export default async function EmailSettingsPage() {
  await connection();

  const settings = await getMailSettings();

  return (
    <>
      <PageHeader
        title="Email / SMTP"
        description="Add mail server credentials here. Once saved, newsletter welcome mail and other outbound email use them automatically — no .env edit required."
      />
      <MailSettingsForm settings={settings} />
    </>
  );
}
