"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";

import { staffQrAction } from "@/app/admin/actions";

import { primaryButtonClass, secondaryButtonClass } from "./AdminUi";

/** "qr-Nadia-Rahman.png", without the characters file names cannot hold. */
function fileName(name: string, id: string): string {
  const safe = name.trim().replace(/[\\/:*?"<>|\s]+/g, "-");

  return `qr-${safe || id}.png`;
}

/** A "QR" action that opens a window with the code of the staff member's public profile, ready to download. */
export function StaffQrButton({ id, name }: { id: string; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [code, setCode] = useState<Awaited<ReturnType<typeof staffQrAction>>>({});
  const [loading, startLoading] = useTransition();

  const open = () => {
    setCode({});
    dialog.current?.showModal();

    startLoading(async () => setCode(await staffQrAction(id)));
  };

  return (
    <>
      <button type="button" onClick={open} aria-label={`QR code of ${name}`} className="cursor-pointer hover:underline">
        QR
      </button>
      <dialog ref={dialog} aria-label={`QR code of ${name}`} className="m-auto w-[min(360px,calc(100vw-32px))] rounded-lg border border-line bg-white p-5 text-center font-normal text-charade backdrop:bg-black/50">
        <p className="text-sm font-bold text-ink">{name}</p>
        <p className="mt-1 text-xs text-muted">Scan to open the public profile.</p>

        <div className="relative mx-auto mt-4 flex aspect-square w-[260px] max-w-full items-center justify-center">
          {code.image ? (
            <Image src={code.image} alt={`QR code that opens the profile of ${name}`} fill unoptimized sizes="260px" />
          ) : (
            <p role={code.error ? "alert" : "status"} className={code.error ? "text-xs text-live" : "text-xs text-muted"}>
              {code.error ?? (loading ? "Making the QR code…" : "")}
            </p>
          )}
        </div>

        {/* {code.url && (
          <a href={code.url} target="_blank" rel="noreferrer" className="mt-3 block text-[11px] leading-4 break-all text-ink underline">
            {code.url}
          </a>
        )} */}

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {code.image && (
            <a href={code.image} download={fileName(name, id)} className={primaryButtonClass("h-9 px-4 text-xs")}>
              Download QR code
            </a>
          )}
          <button type="button" onClick={() => dialog.current?.close()} className={secondaryButtonClass("h-9 px-4 text-xs")}>
            Close
          </button>
        </div>
      </dialog>
    </>
  );
}
