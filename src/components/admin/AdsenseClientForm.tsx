"use client";

import { useActionState } from "react";

import { saveAdsenseClientAction, saveDefaultAdSlotAction, saveSampleAdsAction } from "@/app/admin/actions";
import type { AdSenseConnection, AdSenseReading, FormState } from "@/lib/admin/types";

import { Field, FormMessage, secondaryButtonClass, TextInput } from "./AdminUi";

const initial: FormState = { status: "idle", message: "" };

/** The AdSense ad unit that fills every ad place without an ad of its own. */
export function DefaultAdSlotForm({ slot, units }: { slot: string; units: NonNullable<AdSenseReading["adUnits"]> }) {
  const [state, action, pending] = useActionState(saveDefaultAdSlotAction, initial);

  return (
    <form action={action} aria-busy={pending} className="flex flex-col gap-4">
      <Field label="Ad unit ID" hint="The number in data-ad-slot of an AdSense display ad unit.">
        <TextInput
          // A new value from the server replaces what was typed.
          key={slot}
          name="adsenseDefaultSlot"
          defaultValue={slot}
          inputMode="numeric"
          pattern="[0-9]{6,20}"
          autoComplete="off"
          placeholder="1234567890"
          list="adsense-units"
          className="max-w-[320px]"
        />
      </Field>
      {units.length > 0 && (
        <datalist id="adsense-units">
          {units.filter((unit) => unit.active).map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.name}
            </option>
          ))}
        </datalist>
      )}
      <FormMessage status={state.status} message={state.message} />
      <button type="submit" disabled={pending} className={secondaryButtonClass("self-start")}>
        {pending ? "Saving…" : "Save ad unit"}
      </button>
    </form>
  );
}

/** Whether sample ads stand in the empty ad places. */
export function SampleAdsForm({ show }: { show: boolean }) {
  const [state, action, pending] = useActionState(saveSampleAdsAction, initial);

  return (
    <form action={action} aria-busy={pending} className="flex flex-col gap-4">
      <label className="flex items-start gap-2.5 text-[13px] leading-5 text-ink">
        {/* A new value from the server replaces what was ticked. */}
        <input key={String(show)} type="checkbox" name="showSampleAds" defaultChecked={show} className="mt-0.5 size-4 accent-[#09090b]" />
        Show sample ads in empty places until a real ad arrives
      </label>
      <FormMessage status={state.status} message={state.message} />
      <button type="submit" disabled={pending} className={secondaryButtonClass("self-start")}>
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}

/** The Google Cloud OAuth client the dashboard signs in with. The saved secret is never sent back to the browser. */
export function AdsenseClientForm({ clientId, hasClientSecret }: Pick<AdSenseConnection, "clientId" | "hasClientSecret">) {
  const [state, action, pending] = useActionState(saveAdsenseClientAction, initial);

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
      </div>
      <FormMessage status={state.status} message={state.message} />
      <button type="submit" disabled={pending} className={secondaryButtonClass("self-start")}>
        {pending ? "Saving…" : "Save client"}
      </button>
    </form>
  );
}
