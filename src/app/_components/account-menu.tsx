"use client";

import { iconButton } from "./buttons";
import { useTranslations } from "next-intl";

import { signOut } from "../actions";
import { forgetDriveAccess } from "@/lib/google-drive/picker";
import { Avatar } from "./avatar";
import { clearFilters } from "./filters";
import { LanguageSwitch } from "./language-switch";
import { ThemeSwitch } from "./theme-switch";
import { AddBoard } from "./board-flags";

/** `first` is true while the person has only the default board: there are no flags yet, so this is where a second board is added. */
export function AccountMenu({ name, email, avatar, first }: { name: string; email: string; avatar: string | null; first: boolean }) {
  const t = useTranslations("account");
  return (
    <>
      <button type="button" popoverTarget="account-menu" aria-label={t("label")} data-tooltip={t("label")} className={iconButton}>
        <Avatar name={name} url={avatar} size={32} />
      </button>
      <div id="account-menu" popover="auto" className="note paper menu w-64 p-2 text-sm">
        <div className="flex items-center gap-3 px-2 py-2">
          <Avatar name={name} url={avatar} size={44} />
          <div className="min-w-0">
            <p className="font-hand text-xl leading-6 break-words">{name}</p>
            <p className="text-xs break-all note-muted">{email}</p>
          </div>
        </div>
        <div className="my-1 border-t border-dashed border-current/20" />
        <ThemeSwitch />
        {first && (
          <>
            <div className="my-1 border-t border-dashed border-current/20" />
            <AddBoard onDone={() => document.getElementById("account-menu")?.hidePopover()} />
          </>
        )}
        <div className="my-1 border-t border-dashed border-current/20" />
        <LanguageSwitch />
        <div className="my-1 border-t border-dashed border-current/20" />
        <form action={signOut} onSubmit={() => {
          forgetDriveAccess();
          clearFilters();
        }}>
          <button className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-start hover:bg-foreground/[0.07]">
            <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" /></svg>
            {t("signOut")}
          </button>
        </form>
      </div>
    </>
  );
}
