"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { previewImport, runImport, type Problem } from "@/lib/import/client";
import type { Summary } from "@/lib/import/parse";
import { iconButton } from "./buttons";
import { Icon } from "./icon";
import { Picker } from "./picker";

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
  const busy = state.step === "checking" || state.step === "working";
  const problem = state.step === "problem" ? state.problem : null;
  return (
    <div className="flex flex-col gap-2 p-1" data-testid={`import-${state.step}`}>
      {state.step === "choose" && <p className="px-1">{t("hint")}</p>}
      {state.step === "checking" && <p role="status" className="px-1">{t("checking")}</p>}
      {state.step === "working" && <p role="status" className="px-1">{t("working")}</p>}
      {state.step === "preview" && (
        <div className="px-1" data-testid="import-summary">
          <p>{t("found")}</p>
          <ul className="ms-5 list-disc">
            {state.summary.boards > 0 && <li>{t("boards", { count: state.summary.boards })}</li>}
            <li>{t("cards", { count: state.summary.cards })}</li>
            {state.summary.subcards > 0 && <li>{t("subcards", { count: state.summary.subcards })}</li>}
          </ul>
          {state.summary.leftOut.length > 0 && (
            <p className="pt-1 note-muted" data-testid="import-left-out">{t("leftOut")} {state.summary.leftOut.map((k) => t(LEFT_OUT[k])).join(", ")}</p>
          )}
          <p className="pt-1 note-muted">{t("copy")}</p>
        </div>
      )}
      {problem && (
        <p role="alert" data-testid="import-problem" className="px-1 text-danger">
          {problem.key === "invalid" ? (problem.card ? t("invalid", { card: problem.card }) : t("invalidFile"))
            : problem.key === "unfinishedParts" ? t("unfinishedParts", { card: problem.card ?? "" })
            : problem.key === "failed" && problem.incomplete ? t("failedIncomplete")
            : t(problem.key)}
        </p>
      )}
      <div className="flex items-center justify-end gap-1">
        {state.step === "preview" && (
          <>
            <button type="button" className={iconButton} aria-label={t("cancel")} data-tooltip={t("cancel")} data-testid="import-cancel" onClick={onCancel}><Icon e="✖️" /></button>
            <button type="button" className={iconButton} aria-label={t("confirm")} data-tooltip={t("confirm")} data-testid="import-confirm" onClick={onConfirm}><Icon e="✅" /></button>
          </>
        )}
        {(state.step === "choose" || state.step === "problem") && (
          <button type="button" className={iconButton} disabled={busy} aria-label={t("choose")} data-tooltip={t("choose")} data-testid="import-choose" onClick={onChoose}><Icon e="📂" /></button>
        )}
      </div>
    </div>
  );
}

/**
 * The control that imports an export file: an icon that opens a small panel. The file is read here, checked by the server and
 * summed up, and nothing is made until the person confirms. Afterwards the app goes to where the cards are.
 */
export function ImportButton({ panel, className = "", onDone = () => {} }: { panel: string; className?: string; /** Called when an import is made, before going to it: the sheet this sits in is closed there. */ onDone?: () => void }) {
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
    setState({ step: "checking" });
    const read = await file.text().catch(() => "");
    const checked = await previewImport(read);
    if (mine !== pick.current) return;
    text.current = read;
    setState(checked.ok ? { step: "preview", summary: checked.summary } : { step: "problem", problem: checked.problem });
  }

  async function confirm() {
    const mine = ++pick.current;
    setState({ step: "working" });
    const made = await runImport(text.current);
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
      <button type="button" popoverTarget={panel} className={`${iconButton} ${className}`} aria-label={t("label")} data-tooltip={t("label")} data-testid="import-button">
        <Icon e="📥" />
      </button>
      <Picker id={panel} data-testid="import-panel" className="style-menu note paper min-w-[16rem] max-w-[20rem] p-2" onToggle={(e) => { if ((e.nativeEvent as ToggleEvent).newState === "closed") { pick.current++; text.current = ""; setState({ step: "choose" }); } }}>
        <input ref={input} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-hidden data-testid="import-file" onChange={(e) => void chosen(e.target.files?.[0])} />
        <ImportChoices state={state} onChoose={() => input.current?.click()} onConfirm={() => void confirm()} onCancel={() => { text.current = ""; setState({ step: "choose" }); }} />
      </Picker>
    </>
  );
}
