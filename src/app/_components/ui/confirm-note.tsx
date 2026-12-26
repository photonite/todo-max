"use client";

import { primary, secondary } from "./buttons";
import { Rich } from "./rich";
import { Sheet } from "./sheet";

/** A sticky-note confirmation dialog in the app's paper style, used when leaving a draft or an in-flight save. */
export function ConfirmNote({
  title,
  body,
  confirmLabel,
  stayLabel,
  danger = false,
  onConfirm,
  onStay,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  stayLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onStay: () => void;
}) {
  return (
    <Sheet title={title} bare showCloseButton={false} onClose={onStay}>
      <div
        data-color={danger ? "pink" : "yellow"}
        data-paper="plain"
        className="note paper relative flex -rotate-[0.6deg] flex-col gap-3 p-6 pt-8"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-2 rounded-[2px] bg-[#f4e8c1]/85 shadow-sm ring-1 ring-black/5"
        />
        <h2 className="font-hand text-2xl leading-tight"><Rich text={title} /></h2>
        <p className="text-sm leading-relaxed">{body}</p>
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <button type="button" className={`${secondary} ${danger ? "text-danger" : ""}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
          <button type="button" className={primary} data-autofocus onClick={onStay}>
            {stayLabel}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
