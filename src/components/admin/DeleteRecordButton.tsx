"use client";

import { useActionState } from "react";

import { deleteRecordAction } from "@/app/admin/actions";
import type { FormState } from "@/lib/admin/types";

import { FormMessage, secondaryButtonClass } from "./AdminUi";

const initialState: FormState = { status: "idle", message: "" };

interface DeleteRecordButtonProps {
  resource: string;
  id: string;
  /** Asked before deleting; nothing happens unless it is confirmed. */
  question?: string;
  /** A text button that sits among a table row's links, instead of the page header's button. */
  compact?: boolean;
}

/** Deletes a record, saying why when the server refuses. */
export function DeleteRecordButton({ resource, id, question, compact }: DeleteRecordButtonProps) {
  const [state, action, pending] = useActionState(deleteRecordAction.bind(null, resource, id), initialState);

  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (question && !window.confirm(question)) {
          event.preventDefault();
        }
      }}
      className={compact ? "flex flex-col items-start gap-1" : "flex flex-wrap items-center gap-3"}
    >
      {!compact && <FormMessage status={state.status} message={state.message} />}
      <button
        type="submit"
        disabled={pending}
        className={compact ? "cursor-pointer text-live hover:underline disabled:cursor-default disabled:opacity-50" : secondaryButtonClass("text-live hover:border-live")}
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
      {compact && state.status === "error" && (
        <span role="alert" className="max-w-[220px] text-[11px] leading-4 font-normal text-live">
          {state.message}
        </span>
      )}
    </form>
  );
}
