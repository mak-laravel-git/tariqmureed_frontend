"use client";

import { useActionState } from "react";

import type { FormState, GoogleConnection } from "@/lib/admin/types";

import { Field, FormMessage, secondaryButtonClass, TextInput } from "./AdminUi";

const initial: FormState = { status: "idle", message: "" };

interface GoogleClientFormProps extends Pick<GoogleConnection, "clientId" | "hasClientSecret"> {
  /** The server action that saves this page's connection. */
  save: (previous: FormState, formData: FormData) => Promise<FormState>;
  /** The Analytics property to read; left out on pages that have no property to choose. */
  propertyId?: string;
}

/** The Google Cloud OAuth client a dashboard page signs in with. The saved secret is never sent back to the browser. */
export function GoogleClientForm({ save, clientId, hasClientSecret, propertyId }: GoogleClientFormProps) {
  const [state, action, pending] = useActionState(save, initial);

  return (
    <form action={action} aria-busy={pending} className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Field label="Client ID">
          <TextInput name="clientId" defaultValue={clientId} required autoComplete="off" placeholder="…apps.googleusercontent.com" />
        </Field>
        <Field label="Client secret">
          <TextInput
            name="clientSecret"
            type="password"
            required={!hasClientSecret}
            autoComplete="new-password"
            placeholder={hasClientSecret ? "Saved. Leave blank to keep it." : ""}
          />
        </Field>
        {propertyId !== undefined && (
          <Field label="Property ID" hint="A number, found in Google Analytics under Admin, Property details.">
            <TextInput name="propertyId" defaultValue={propertyId} required inputMode="numeric" pattern="[0-9]{6,15}" autoComplete="off" placeholder="123456789" />
          </Field>
        )}
      </div>
      <FormMessage status={state.status} message={state.message} />
      <button type="submit" disabled={pending} className={secondaryButtonClass("self-start")}>
        {pending ? "Saving…" : "Save details"}
      </button>
    </form>
  );
}
