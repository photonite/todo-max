"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { browserStorage, exportUrl, readChoices, runExport, saveChoices, saveFile, type Outcome } from "../../../lib/export/client";
import { FORMATS, type Detail, type ExportOptions } from "../../../lib/export/options";
import { iconButton } from "@/app/_components/ui/buttons";
import { Checkbox } from "@/app/_components/ui/checkbox";
import { Icon } from "@/app/_components/ui/icon";
import { ExportGlyph } from "@/app/_components/ui/glyphs";
import { anchoredTo, Hosted, opening, Picker, type OpenedFrom } from "@/app/_components/ui/picker";
import { menuHeading, menuRow } from "@/app/_components/ui/class-names";


/** What a person can leave out, by what they are exporting. Text has no way to hold how a card is arranged, so Markdown has no such choice. */
export const detailsFor = (scope: "card" | "board" | "all", format: ExportOptions["format"]): Detail[] =>
  ["comments", "activity", "people", "attachments", ...(format === "json" ? (["arrangement"] as const) : []), scope === "card" ? "subcards" : "shared"];

export function ExportChoices({ scope, options, onChange, busy, problem, onExport }: {
  scope: "card" | "board" | "all";
  options: ExportOptions;
  onChange: (next: ExportOptions) => void;
  busy: boolean;
  problem: Exclude<Outcome, "done"> | null;
  onExport: () => void;
}) {
  const t = useTranslations("export");
  return (
    <>
      <p className={menuHeading}>{t("format")}</p>
      <div role="radiogroup" aria-label={t("format")} className="flex flex-col">
        {FORMATS.map((format) => (
          <button key={format} type="button" role="radio" aria-checked={options.format === format} data-testid={`export-format-${format}`} className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-start hover:bg-foreground/[0.06] ${options.format === format ? "bg-foreground/10 ring-1 ring-current/30" : ""}`} onClick={() => onChange({ ...options, format })}>
            {t(format === "json" ? "formatJson" : "formatMarkdown")}
          </button>
        ))}
      </div>
      <p className="px-2 pt-2 pb-1 font-hand text-base note-muted">{t("include")}</p>
      <ul className="flex flex-col">
        {detailsFor(scope, options.format).map((name) => (
          <li key={name}>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 hover:bg-foreground/[0.06]">
              <Checkbox size={22} checked={options[name]} data-testid={`export-detail-${name}`} onChange={(e) => onChange({ ...options, [name]: e.target.checked })} />
              <span>{t(name)}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2 px-1 pt-1">
        <div className="min-w-0 flex-1 text-sm">
          {busy && <p role="status" data-testid="export-working">{t("working")}</p>}
          {problem && !busy && <p role="alert" data-testid="export-problem" className="text-danger">{t(problem === "gone" ? "gone" : problem === "tooLarge" ? "tooLarge" : "failed")}</p>}
        </div>
        <button type="button" className={iconButton} disabled={busy} aria-label={t("label")} data-tooltip={t("label")} data-testid="export-go" onClick={onExport}>
          <Icon e="✅" />
        </button>
      </div>
    </>
  );
}

/**
 * The control that exports a card or a board: an icon that opens a small panel to choose the format and what goes in. `id` is null for
 * the default board. The last choices are kept on this device and come back the next time.
 */
export function ExportButton({ scope, id, panel, board = null, className = "", row = false, from }: { scope: "card" | "board" | "all"; id: string | null; panel: string; board?: string | null; className?: string; /** A full-width line of a menu, in one colour, with its name. */ row?: boolean; from?: OpenedFrom }) {
  const t = useTranslations("export");
  const [options, setOptions] = useState<ExportOptions>(() => readChoices(undefined));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Exclude<Outcome, "done"> | null>(null);

  async function go() {
    saveChoices(browserStorage(), options);
    setBusy(true);
    setProblem(null);
    const outcome = await runExport(exportUrl(scope, id, options, board), `${t(scope === "card" ? "fallbackCard" : scope === "board" ? "fallbackBoard" : "fallbackAll")}.${options.format === "json" ? "json" : "md"}`, saveFile);
    setBusy(false);
    if (outcome === "done") document.getElementById(panel)?.hidePopover();
    else setProblem(outcome);
  }

  return (
    <>
      <button type="button" {...opening(panel, from)} className={row ? menuRow : `${iconButton} ${className}`} aria-label={t(scope)} {...(!row && { "data-tooltip": t(scope) })} data-testid={`export-${scope}-button`}>
        <ExportGlyph mono={row} />
        {row && t(scope)}
      </button>
      <Hosted from={from}>
        <Picker id={panel} style={anchoredTo(from)} data-testid="export-panel" className="style-menu near-button note paper min-w-[16rem] p-2" onToggle={(e) => { if ((e.nativeEvent as ToggleEvent).newState === "open") { setOptions(readChoices(browserStorage())); setProblem(null); } }}>
          <ExportChoices scope={scope} options={options} onChange={setOptions} busy={busy} problem={problem} onExport={go} />
        </Picker>
      </Hosted>
    </>
  );
}

/** The export control of a board. Unsorted has none: it is not stored, and has nothing of its own to export. */
export function BoardExport({ board, unsorted = false, panel, row = false, from }: { board: string | null; unsorted?: boolean; panel: string; row?: boolean; from?: OpenedFrom }) {
  return unsorted ? null : <ExportButton scope="board" id={board} panel={panel} row={row} from={from} />;
}
