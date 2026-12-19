"use client";

import { useTranslations } from "next-intl";
import { iconButton } from "./buttons";
import { Rich } from "./rich";

import { useLayoutEffect, useRef, useState } from "react";

/** Open state for a sheet, closed again when Next hides the route so it isn't open on return. */
export function useSheet() {
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => () => setOpen(false), []);
  return [open, setOpen] as const;
}

/** A modal that rises from the bottom on small screens and is centered on large ones. */
export function Sheet({
  title,
  onClose,
  bare = false,
  wide = false,
  showCloseButton = true,
  closeAt = "top-7 end-7",
  children,
}: {
  title: string;
  onClose: () => void;
  /** The content brings its own surface, such as a sticky note: no heading and no background. */
  bare?: boolean;
  /** Room for more than a note: a larger panel on a wide screen. */
  wide?: boolean;
  /** Whether to render the sheet's default close action. */
  showCloseButton?: boolean;
  /** Where the close button sits on a bare sheet, as positioning classes. */
  closeAt?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    dialog?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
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
      className={`m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-x-clip overflow-y-auto p-0 text-foreground backdrop:bg-black/40 sm:m-auto ${wide ? "sm:max-w-2xl" : "sm:max-w-md"} ${bare ? "bg-transparent" : "rounded-t-2xl bg-surface sm:rounded-2xl"}`}
    >
      {bare ? (
        // Room around the note for a frame's sticker, which sticks out past its edge.
        <div className="relative px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {children}
          {/* After the content, so it isn't the first thing focused. */}
          {showCloseButton && <SheetCloseButton onClose={onClose} drawn className={`close-chip !absolute ${closeAt} text-[#262420]`} />}
        </div>
      ) : (
      <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold"><Rich text={title} /></h2>
          {showCloseButton && <SheetCloseButton onClose={onClose} className="-me-2 !text-base" />}
        </div>
        {children}
      </div>
      )}
    </dialog>
  );
}

export function SheetCloseButton({ onClose, className = "", drawn = false }: { onClose: () => void; className?: string; drawn?: boolean }) {
  const t = useTranslations("sheet");
  return (
    <button type="button" onClick={onClose} aria-label={t("close")} data-tooltip={t("close")} className={`${iconButton} ${className}`}>
      {drawn ? (
        <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /></svg>
      ) : "✕"}
    </button>
  );
}
