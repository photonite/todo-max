"use client";

import { signOut } from "../actions";

export function AccountMenu({ email }: { email: string }) {
  return (
    <>
      <button type="button" popoverTarget="account-menu" aria-label="Account" className="flex size-11 items-center justify-center rounded-full hover:bg-foreground/10">
        <span aria-hidden className="flex size-8 items-center justify-center rounded-full bg-foreground/10 text-sm font-medium uppercase">{email[0]}</span>
      </button>
      <div id="account-menu" popover="auto" className="fixed inset-auto top-16 right-4 m-0 w-64 rounded-xl border border-foreground/15 bg-background p-2 text-sm text-foreground shadow-lg">
        <p className="px-2 py-2 break-all opacity-70">{email}</p>
        <form action={signOut}>
          <button className="flex min-h-11 w-full items-center rounded-lg px-2 text-left hover:bg-foreground/10">Sign out</button>
        </form>
      </div>
    </>
  );
}
