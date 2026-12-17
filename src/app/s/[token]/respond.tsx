"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

const primary = "w-full rounded-lg bg-foreground px-4 py-2.5 font-medium text-background hover:opacity-90 disabled:opacity-50";
const secondary = "w-full rounded-lg border border-foreground/20 px-4 py-2.5 font-medium hover:bg-foreground/5 disabled:opacity-50";

function Submit({ className, children }: { className: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending}>{children}</button>;
}

export function Respond({ accept, reject, declining = false }: { accept: () => Promise<void>; reject: () => Promise<void>; declining?: boolean }) {
  const [confirming, setConfirming] = useState(declining);

  if (confirming)
    return (
      <div className="flex flex-col gap-2">
        <p className="text-sm">Reject this todo? You won&apos;t be able to accept it from this link.</p>
        <form action={reject}>
          <Submit className={`${secondary} text-danger`}>Yes, reject</Submit>
        </form>
        <button type="button" className={secondary} onClick={() => setConfirming(false)}>Cancel</button>
      </div>
    );

  return (
    <div className="flex flex-col gap-2">
      <form action={accept}>
        <Submit className={primary}>Accept</Submit>
      </form>
      <button type="button" className={secondary} onClick={() => setConfirming(true)}>Reject</button>
    </div>
  );
}
