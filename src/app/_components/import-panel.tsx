"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { previewImport, runImport, type Problem } from "@/lib/import/client";
import { MAX_BYTES, type Summary } from "@/lib/import/parse";
import type { Place } from "@/lib/import/write";
import { iconButton } from "./buttons";
import { Icon } from "./icon";
import { ImportGlyph } from "./glyphs";
import { anchoredTo, Hosted, opening, Picker, type OpenedFrom } from "./picker";

export type Step =
  | { step: "choose" }
  | { step: "checking" }
  | { step: "preview"; summary: Summary }
  | { step: "working" }
  | { step: "problem"; problem: Problem };

const LEFT_OUT = { comments: "leftOutComments", activity: "leftOutActivity", people: "leftOutPeople", arrangement: "leftOutArrangement" } as const;

/** What the panel shows at each step. It holds no state of its own: the button below moves between the steps. */
export function ImportChoices({ state, onChoose, onConfirm, onCancel }: { state: Step; onChoose: () => void; onConfirm: () => void; onCancel: () => void }) {
  const t = useTranslations("import");
  const problem = state.step === "problem" ? state.problem : null;
  return (
    <div className="flex flex-col gap-1" data-step={state.step}>
      <p className="px-2 pt-1 font-hand text-base note-muted">{t("label")}</p>
      {problem && (
        <p role="alert" data-testid="import-problem" className="flex items-start gap-2 rounded-lg bg-danger/10 px-2 py-2 text-danger">
          <Icon e="⚠️" />
          <span className="min-w-0 flex-1">
            {problem.key === "invalid" ? (problem.card ? t("invalid", { card: problem.card }) : t("invalidFile"))
              : problem.key === "unfinishedParts" ? t("unfinishedParts", { card: problem.card ?? "" })
              : problem.key === "failed" && problem.incomplete ? t("failedIncomplete")
              : t(problem.key)}
          </span>
        </p>
      )}
      {(state.step === "checking" || state.step === "working") && <p role="status" className="px-2 py-2">{t(state.step)}</p>}
      {(state.step === "choose" || state.step === "problem") && (
        <button type="button" className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-dashed border-current/30 px-2 text-start hover:bg-foreground/[0.06]" data-testid="import-choose" onClick={onChoose}>
          <Icon e="📂" />
          {state.step === "choose" ? t("hint") : t("choose")}
        </button>
      )}
      {state.step === "preview" && (
        <>
          <div className="flex flex-col gap-1 px-2 pb-1" data-testid="import-summary">
            <p className="note-muted">{t("found")}</p>
            <ul className="flex flex-col font-hand text-xl leading-7">
              {state.summary.boards > 0 && <li>{t("boards", { count: state.summary.boards })}</li>}
              <li>{t("cards", { count: state.summary.cards })}</li>
              {state.summary.subcards > 0 && <li>{t("subcards", { count: state.summary.subcards })}</li>}
            </ul>
            {state.summary.leftOut.length > 0 && (
              <p className="pt-1 text-sm note-muted" data-testid="import-left-out">{t("leftOut")} {state.summary.leftOut.map((k) => t(LEFT_OUT[k])).join(", ")}</p>
            )}
            <p className="text-sm note-muted">{t("copy")}</p>
          </div>
          <div className="flex items-center justify-end gap-1">
            <button type="button" className={iconButton} aria-label={t("cancel")} data-tooltip={t("cancel")} data-testid="import-cancel" onClick={onCancel}><Icon e="✖️" /></button>
            <button type="button" className={iconButton} aria-label={t("confirm")} data-tooltip={t("confirm")} data-testid="import-confirm" onClick={onConfirm}><Icon e="✅" /></button>
          </div>
        </>
      )}
    </div>
  );
}

const ROW = "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-start hover:bg-foreground/[0.07]";

/**
 * The control that imports an export file: an icon that opens a small panel. The file is read here, checked by the server and
 * summed up, and nothing is made until the person confirms. Afterwards the app goes to where the cards are.
 */
export function ImportButton({ panel, into = "unsorted", className = "", row = false, from, onDone = () => {} }: { panel: string; /** A full-width line of a menu, in one colour, with its name. */ row?: boolean; from?: OpenedFrom; /** Where a card file's cards go: the board this is started from, or Unsorted. */ into?: Place; className?: string; /** Called when an import is made, before going to it: the sheet this sits in is closed there. */ onDone?: () => void }) {
  const t = useTranslations("import");
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const text = useRef("");
  /** Which choice of file is current: an answer to an older one, or to a panel since closed, is dropped. */
  const pick = useRef(0);
  const [state, setState] = useState<Step>({ step: "choose" });

  async function chosen(file: File | undefined) {
    if (!file) return;
    const mine = ++pick.current;
    // Cleared now that the file is in hand, so the same file can be chosen again whatever becomes of this check.
    if (input.current) input.current.value = "";
    // Refused before it is read, so a huge file is never loaded or sent.
    if (file.size > MAX_BYTES) return setState({ step: "problem", problem: { key: "tooLarge" } });
    setState({ step: "checking" });
    const read = await file.text().catch(() => "");
    const checked = await previewImport(read, fetch, into);
    if (mine !== pick.current) return;
    text.current = read;
    setState(checked.ok ? { step: "preview", summary: checked.summary } : { step: "problem", problem: checked.problem });
  }

  async function confirm() {
    const mine = ++pick.current;
    setState({ step: "working" });
    const made = await runImport(text.current, fetch, into);
    // The panel was closed, and perhaps used again, while this ran: what it made is made, but it has no say in the panel now.
    if (mine !== pick.current) return;
    if (!made.ok) return setState({ step: "problem", problem: made.problem });
    document.getElementById(panel)?.hidePopover();
    text.current = "";
    onDone();
    router.push(made.where);
    router.refresh();
  }

  return (
    <>
      <button type="button" {...opening(panel, from)} className={row ? ROW : `${iconButton} ${className}`} aria-label={t("label")} {...(!row && { "data-tooltip": t("label") })} data-testid="import-button">
        <ImportGlyph mono={row} />
        {row && t("label")}
      </button>
      <Hosted from={from}>
        <Picker id={panel} style={anchoredTo(from)} data-testid="import-panel" className="style-menu near-button note paper min-w-[18rem] max-w-[22rem] p-2" onToggle={(e) => { if ((e.nativeEvent as ToggleEvent).newState === "closed") { pick.current++; text.current = ""; setState({ step: "choose" }); } }}>
          <input ref={input} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-hidden data-testid="import-file" onChange={(e) => void chosen(e.target.files?.[0])} />
          <ImportChoices state={state} onChoose={() => input.current?.click()} onConfirm={() => void confirm()} onCancel={() => { text.current = ""; setState({ step: "choose" }); }} />
        </Picker>
      </Hosted>
    </>
  );
}
