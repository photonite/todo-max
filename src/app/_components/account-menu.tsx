"use client";

import { signOut } from "../actions";
import { Avatar } from "./avatar";
import { ThemeSwitch } from "./theme-switch";

export function AccountMenu({ name, email, avatar }: { name: string; email: string; avatar: string | null }) {
  return (
    <>
      <button type="button" popoverTarget="account-menu" aria-label="Account" data-tooltip="Account" data-tooltip-side="left" className="flex size-11 items-center justify-center rounded-full hover:bg-foreground/10">
        <Avatar name={name} url={avatar} size={32} />
      </button>
      <div id="account-menu" popover="auto" className="fixed inset-auto top-16 right-4 m-0 w-64 rounded-xl border border-foreground/15 bg-surface p-2 text-sm text-foreground shadow-lg">
        <p className="px-2 py-2 break-all">{email}</p>
        <ThemeSwitch />
        <form action={signOut} className="mt-1">
          <button className="flex min-h-11 w-full items-center rounded-lg px-2 text-left hover:bg-foreground/10">Sign out</button>
        </form>
      </div>
    </>
  );
}
