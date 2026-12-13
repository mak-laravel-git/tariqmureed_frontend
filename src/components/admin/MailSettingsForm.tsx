"use client";

import { useActionState } from "react";

import { saveMailSettingsAction, testMailAction } from "@/app/admin/actions";
import type { FormState, MailSettings } from "@/lib/admin/types";

import { Card, CardHeader, Field, FormMessage, primaryButtonClass, secondaryButtonClass, SelectInput, TextInput } from "./AdminUi";

const initial: FormState = { status: "idle", message: "" };

/** Admin form for SMTP credentials + a separate test-send form. */
export function MailSettingsForm({ settings }: { settings: MailSettings }) {
  const [saveState, saveAction, saving] = useActionState(saveMailSettingsAction, initial);
  const [testState, testAction, testing] = useActionState(testMailAction, initial);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="lg:col-span-2">
        <CardHeader
          title="SMTP connection"
          description="Enter the mail server the website should use for the daily briefing and other outbound email. Leave the password blank to keep a saved one."
        />
        <form action={saveAction} aria-busy={saving} className="flex flex-col gap-5 p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Mailer" hint="Use SMTP for real delivery. Log only writes to the server log (local testing).">
              <SelectInput name="mailer" defaultValue={settings.mailer} required>
                <option value="smtp">SMTP</option>
                <option value="log">Log (no send)</option>
              </SelectInput>
            </Field>
            <Field label="Encryption" hint="smtps = TLS (usually port 465). smtp or blank for STARTTLS / none (often 587).">
              <SelectInput name="scheme" defaultValue={settings.scheme || ""}>
                <option value="">None / auto</option>
                <option value="smtp">SMTP (STARTTLS)</option>
                <option value="smtps">SMTPS (TLS)</option>
              </SelectInput>
            </Field>
            <Field label="Host">
              <TextInput name="host" defaultValue={settings.host} autoComplete="off" placeholder="smtp.gmail.com" />
            </Field>
            <Field label="Port">
              <TextInput name="port" defaultValue={settings.port} inputMode="numeric" autoComplete="off" placeholder="587" />
            </Field>
            <Field label="Username">
              <TextInput name="username" defaultValue={settings.username} autoComplete="off" placeholder="you@example.com" />
            </Field>
            <Field label="Password">
              <TextInput
                name="password"
                type="password"
                autoComplete="new-password"
                placeholder={settings.hasPassword ? "Saved. Leave blank to keep it." : ""}
              />
            </Field>
            <Field label="From address">
              <TextInput name="fromAddress" type="email" defaultValue={settings.fromAddress} required autoComplete="off" />
            </Field>
            <Field label="From name">
              <TextInput name="fromName" defaultValue={settings.fromName} required autoComplete="off" />
            </Field>
          </div>

          <FormMessage status={saveState.status} message={saveState.message} />

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={saving} className={primaryButtonClass()}>
              {saving ? "Saving…" : "Save SMTP settings"}
            </button>
            {settings.isConfigured ? (
              <span className="text-xs font-medium text-win">Configured — ready to send</span>
            ) : (
              <span className="text-xs font-medium text-muted">Not fully configured yet</span>
            )}
            {settings.usingEnvFallback && (
              <span className="text-xs text-muted">Empty fields still fall back to the server .env mail values.</span>
            )}
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader title="Send a test email" description="Uses the saved settings (or .env fallback) to confirm delivery." />
        <form action={testAction} aria-busy={testing} className="flex flex-col gap-4 p-5">
          <Field label="Send test to">
            <TextInput name="to" type="email" required defaultValue={settings.fromAddress} placeholder="you@example.com" />
          </Field>
          <FormMessage status={testState.status} message={testState.message} />
          <button type="submit" disabled={testing} className={secondaryButtonClass("self-start")}>
            {testing ? "Sending…" : "Send test"}
          </button>
        </form>
      </Card>
    </div>
  );
}
