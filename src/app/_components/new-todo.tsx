"use client";

import { useCallback } from "react";
import { createTodo } from "../actions";
import { Sheet, useSheet } from "./sheet";
import { TodoForm } from "./todo-form";

export function NewTodo() {
  const [open, setOpen] = useSheet();
  const close = useCallback(() => setOpen(false), [setOpen]);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="New todo"
        data-tooltip="New todo"
        data-tooltip-side="left"
        className="!fixed right-5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-10 flex size-14 items-center justify-center rounded-full bg-foreground text-background shadow-lg hover:opacity-90"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
      </button>
      {open && (
        <Sheet title="New todo" onClose={close}>
          <TodoForm action={createTodo} submitLabel="Stick it" onSaved={close} onCancel={close} />
        </Sheet>
      )}
    </>
  );
}
