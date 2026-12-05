"use client";

import { useMemo, useState } from "react";

import { TextInput } from "./AdminUi";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

const HAS_OFFSET = /(?:Z|[+-]\d{2}:?\d{2})$/i;
const NAIVE_LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

/**
 * API ISO (or legacy naive string) → `datetime-local` value in the editor's browser zone.
 */
export function isoToLocalDateTime(iso: string | null | undefined): string {
  if (!iso) {
    return "";
  }

  if (NAIVE_LOCAL.test(iso) && !HAS_OFFSET.test(iso)) {
    return iso.slice(0, 16);
  }

  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** `datetime-local` wall time in the browser zone → UTC ISO, or empty when cleared. */
export function localDateTimeToIso(local: string): string {
  if (!local.trim()) {
    return "";
  }

  const date = new Date(local);

  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

/**
 * Admin date-time field: the picker uses the editor's local clock; the form posts UTC ISO
 * so the API does not re-interpret the value as Asia/Dhaka.
 */
export function LocalDateTimeInput({ name, defaultIso }: { name: string; defaultIso?: string | null }) {
  const [local, setLocal] = useState(() => isoToLocalDateTime(defaultIso));
  const iso = useMemo(() => localDateTimeToIso(local), [local]);

  return (
    <>
      <input type="hidden" name={name} value={iso} />
      <TextInput type="datetime-local" value={local} onChange={(event) => setLocal(event.target.value)} />
    </>
  );
}
