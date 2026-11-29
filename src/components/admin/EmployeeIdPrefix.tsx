"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";

import { saveEmployeeIdPrefixAction } from "@/app/admin/actions";
import type { EmployeeIdSettings, FormState } from "@/lib/admin/types";

import { Card, CardHeader, FormMessage, secondaryButtonClass, TextInput } from "./AdminUi";

const initial: FormState & { next?: string } = { status: "idle", message: "" };

/** Sets the prefix of the Employee IDs, e.g. "TMN" for TMN-0001. */
export function EmployeeIdPrefix({ settings, editable }: { settings: EmployeeIdSettings; editable: boolean }) {
  const [state, action, pending] = useActionState(saveEmployeeIdPrefixAction, initial);
  const [prefix, setPrefix] = useState(settings.prefix);

  // Sent by hand, so that a rejected prefix stays in the field.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);

    startTransition(() => action(data));
  }

  return (
    <Card className="mb-5">
      <CardHeader
        title="Employee ID prefix"
        description={`The next Employee ID is ${state.next ?? settings.next}. Changing the prefix does not change the IDs already given.`}
      />
      <form onSubmit={submit} className="flex flex-wrap items-center gap-2.5 px-5 py-4">
        {/* The field fills its parent: this keeps it short. */}
        <div className="w-40">
          <TextInput
            name="prefix"
            aria-label="Employee ID prefix"
            required
            maxLength={10}
            pattern="[A-Za-z0-9]+"
            title="Letters and numbers only"
            autoComplete="off"
            readOnly={!editable}
            value={prefix}
            onChange={(event) => setPrefix(event.target.value.toUpperCase())}
            className="uppercase"
          />
        </div>
        {editable && (
          <button type="submit" disabled={pending} className={secondaryButtonClass("h-10 px-4 text-xs")}>
            {pending ? "Saving…" : "Save prefix"}
          </button>
        )}
        <FormMessage status={state.status} message={state.message} />
      </form>
    </Card>
  );
}
