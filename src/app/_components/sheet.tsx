"use client";

import { useLayoutEffect, useRef, useState } from "react";

/** Open state for a sheet, closed again when Next hides the route so it isn't open on return. */
export function useSheet() {
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => () => setOpen(false), []);
  return [open, setOpen] as const;
}

/** A modal that rises from the bottom on small screens and is centered on large ones. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // A click on the dialog element itself is a click on the backdrop.
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-surface p-0 text-foreground backdrop:bg-black/40 sm:m-auto sm:max-w-md sm:rounded-2xl"
    >
      <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" data-tooltip="Close" data-tooltip-side="left" className="-mr-2 flex size-11 items-center justify-center rounded-md hover:bg-foreground/10">✕</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
