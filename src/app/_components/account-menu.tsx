"use client";

import { useEffect, useRef } from "react";
import { iconButton } from "./buttons";
import { useTranslations } from "next-intl";

import { signOut } from "../actions";
import { forgetDriveAccess } from "@/lib/google-drive/picker";
import { Avatar } from "./avatar";
import { clearFilters } from "./filters";
import { LanguageSwitch } from "./language-switch";
import { ThemeSwitch } from "./theme-switch";
import { Rich } from "./rich";
import { ExportButton } from "./export-panel";
import { ImportButton } from "./import-panel";
import { AccountTransitionForm } from "./account-transition-form";

export function AccountMenu({ name, email, avatar }: { name: string; email: string; avatar: string | null }) {
  const t = useTranslations("account");
  const menu = useRef<HTMLDivElement>(null);
  // A press outside closes the menu and does nothing else: the click that follows it is swallowed.
  useEffect(() => {
    const panel = menu.current;
    if (!panel) return;
    const press = (e: PointerEvent) => {
      if (!panel.matches(":popover-open") || !(e.target instanceof Element)) return;
      if (panel.contains(e.target) || e.target.closest('[popovertarget="account-menu"]')) return;
      const swallow = (c: Event) => { c.preventDefault(); c.stopPropagation(); };
      document.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => document.removeEventListener("click", swallow, { capture: true }), 600);
    };
    document.addEventListener("pointerdown", press, true);
    return () => document.removeEventListener("pointerdown", press, true);
  }, []);
  return (
    <>
      <button type="button" popoverTarget="account-menu" style={{ anchorName: "--account-menu" } as React.CSSProperties} aria-label={t("label")} data-tooltip={t("label")} className={iconButton}>
        <Avatar name={name} url={avatar} size={32} />
      </button>
      <div ref={menu} id="account-menu" popover="auto" className="note paper menu w-64 p-2 text-sm">
        <div className="flex items-center gap-3 px-2 py-2">
          <Avatar name={name} url={avatar} size={44} />
          <div className="min-w-0">
            <p className="font-hand text-xl leading-6 break-words"><Rich text={name} /></p>
            <p className="text-xs break-all note-muted">{email}</p>
          </div>
        </div>
        <div className="my-1 border-t border-dashed border-current/20" />
        <ThemeSwitch />
        <div className="my-1 border-t border-dashed border-current/20" />
        <LanguageSwitch />
        <div className="my-1 border-t border-dashed border-current/20" />
        {/* Everything at once: all boards and cards out, and a file of boards or cards back in. */}
        <ExportButton scope="all" id={null} panel="export-all" row from={{ menu: "account-menu", anchor: "--account-menu" }} />
        <ImportButton panel="import-account" row from={{ menu: "account-menu", anchor: "--account-menu" }} />
        <div className="my-1 border-t border-dashed border-current/20" />
        <AccountTransitionForm
          action={signOut}
          transition="sign-out"
          className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-start hover:bg-foreground/[0.07]"
          onSuccess={() => { forgetDriveAccess(); clearFilters(); }}
        >
            <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" /></svg>
            {t("signOut")}
        </AccountTransitionForm>
      </div>
    </>
  );
}
