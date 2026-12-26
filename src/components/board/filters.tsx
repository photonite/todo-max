"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { isActive, matches, none, NOBODY, STATUS_GROUPS, type Facts, type Selection, type StatusGroup } from "@/lib/todos/filters";
import type { Person } from "@/lib/todos/view";
import { Avatar } from "@/components/ui/avatar";
import { iconButton, quiet } from "@/components/ui/buttons";
import { useTranslations } from "next-intl";
import * as PaperArt from "@/components/art/paper";
import { useBoardSearch } from "@/components/search/board-search";
import { useAllBoards, useEverywhere, useSwitchEverywhere } from "@/components/search/search-handoff";
import { useEverywhereFound } from "@/components/search/search-page";

// The selection belongs to the tab: it survives opening a todo and reloading, and a new visit starts unfiltered.
const KEY = "todo-max:filters";
let selection: Selection | null = null;
const listeners = new Set<() => void>();

function read(): Selection {
  if (selection) return selection;
  selection = none;
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (saved && typeof saved === "object") {
      const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
      const s = saved as Record<string, unknown>;
      selection = { status: STATUS_GROUPS.filter((g) => list(s.status).includes(g)), owners: list(s.owners), assignees: list(s.assignees) };
    }
  } catch {
    // No storage, or something else under our key: start unfiltered.
  }
  return selection;
}

function write(next: Selection) {
  selection = next;
  try {
    if (isActive(next)) sessionStorage.setItem(KEY, JSON.stringify(next));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Filtering still works, it just won't survive a reload.
  }
  listeners.forEach((f) => f());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export const clearFilters = () => write(none);
/** The filters chosen, the same on every board and on the search page, so they carry between them. */
export const chooseFilters = write;
export const useSelection = () => useSyncExternalStore(subscribe, read, () => none);
/** Whether any filter is on. */
export const useFiltering = () => isActive(useSelection());
/** Whether a filter or the search could be hiding a note, so nothing may be dragged past it. */
export function useNarrowed() {
  const filtering = useFiltering();
  return useBoardSearch().hits !== null || filtering;
}
/** The notes the filters and the search hide on the open board, for the selection bar to count. */
let hiddenNow: ReadonlySet<string> = new Set();
const hiddenListeners = new Set<() => void>();
const publishHidden = (ids: ReadonlySet<string>) => { hiddenNow = ids; hiddenListeners.forEach((f) => f()); };
const subscribeHidden = (f: () => void) => { hiddenListeners.add(f); return () => { hiddenListeners.delete(f); }; };
const emptyHidden: ReadonlySet<string> = new Set();
export const useHiddenNotes = () => useSyncExternalStore(subscribeHidden, () => hiddenNow, () => emptyHidden);

/** Whether a note is shown: it passes the filters, and while searching the search found it. */
const shows = (f: Facts, selected: Selection, hits: ReturnType<typeof useBoardSearch>["hits"]) => matches(f, selected, hits !== null) && (hits === null || hits.has(f.id));

/** The selection, without anyone who is no longer on the board: they could not be unselected. */
function usable(selected: Selection, owners: Person[], assignees: Person[]): Selection {
  return {
    status: selected.status,
    owners: selected.owners.filter((id) => owners.some((p) => p.id === id)),
    assignees: selected.assignees.filter((id) => id === NOBODY || assignees.some((p) => p.id === id)),
  };
}

const statusIcons = {
  todo: PaperArt.StatusTodo,
  doing: PaperArt.StatusDoing,
  done: PaperArt.StatusDone,
  note: PaperArt.StatusNote,
};
export const StatusIcon = ({ group, className }: { group: StatusGroup; className: string }) => {
  const Mark = statusIcons[group];
  return <Mark className={className} />;
};

const flip = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
const choice = "relative flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2 motion-safe:transition hover:bg-foreground/[0.07] aria-pressed:bg-foreground/[0.09] aria-pressed:ring-2 aria-pressed:ring-current/60";
/** The statuses chosen, drawn small enough to fit side by side; the status icon when none is chosen. */
export function StatusMark({ groups }: { groups: StatusGroup[] }) {
  if (!groups.length) return <PaperArt.Status className="size-6" />;
  return <span className="flex">{groups.map((g) => <StatusIcon key={g} group={g} className={groups.length >= 3 ? "size-3.5" : groups.length === 2 ? "size-4.5" : "size-6"} />)}</span>;
}

/** Who made it, and who it is for: the same two drawings on the buttons and over their choices. */
export const OwnerMark = () => <PaperArt.Owner className="size-6" />;
export const TargetMark = () => <PaperArt.Target className="size-6" />;
const Nobody = () => <span aria-hidden className="block size-7 rounded-full border-2 border-dashed border-current/50" />;

export function Faces({ ids, people }: { ids: string[]; people: Person[] }) {
  return (
    <span className="flex -space-x-2">
      {ids.slice(0, 2).map((id) => {
        const p = people.find((x) => x.id === id);
        return p ? <Avatar key={id} name={p.name} url={p.avatar} size={26} /> : <Nobody key={id} />;
      })}
    </span>
  );
}

type FilterName = "status" | "owners" | "assignees";

/** A header menu hangs under its own button on a wide screen; on a phone it is a sheet at the bottom. */
function placeUnder(menu: string, button: HTMLElement) {
  const el = document.getElementById(menu);
  if (!el) return;
  const box = button.getBoundingClientRect();
  el.style.insetInlineEnd = window.innerWidth >= 640 ? `${Math.max(8, document.documentElement.dir === "rtl" ? box.left : window.innerWidth - box.right)}px` : "";
}

/**
 * The board's filters, in its header. They also hide the notes that don't match, so they are mounted whenever the board is.
 */
export function Filters({ facts, owners: boardOwners, assignees: boardAssignees }: { facts: Facts[]; owners: Person[]; assignees: Person[] }) {
  // While every board is searched, the choices and counts are every board's matches'.
  const all = useAllBoards();
  const everywhere = useEverywhere() && all !== null;
  const { found: everywhereFound } = useEverywhereFound(everywhere ? all : null);
  const owners = everywhere ? all.owners : boardOwners;
  const assignees = everywhere ? all.assignees : boardAssignees;
  const selected = usable(useSelection(), owners, assignees);
  const { hits } = useBoardSearch();
  const active = isActive(selected);
  const hidden = facts.filter((f) => !shows(f, selected, hits));
  // The subtasks the search found are marked where their note lists them.
  const found = hits ? [...hits.values()].flatMap((h) => h.subtasks.map((s) => s.id)) : [];
  const hiddenKey = hidden.map((f) => f.id).join(",");
  useEffect(() => {
    publishHidden(new Set(hiddenKey ? hiddenKey.split(",") : []));
    return () => publishHidden(emptyHidden);
  }, [hiddenKey]);
  if (!facts.length) return null;
  return (
    <>
      {(hidden.length > 0 || found.length > 0) && (
        <style>{`${hidden.length ? `${hidden.map((f) => `[data-testid=todo][data-id="${f.id}"]`).join(",")}{display:none}` : ""}${active || hits ? "[data-testid=all-done]{display:none}" : ""}${found.length ? `${found.map((id) => `[data-testid=note-subtasks] [data-sub-id="${id}"]`).join(",")}{background:rgb(255 255 255/.6);border-radius:4px;font-weight:600}` : ""}`}</style>
      )}
      <FilterControls selected={selected} choose={write} facts={everywhere ? everywhereFound.map((h) => h.card.facts) : facts} owners={owners} assignees={assignees} />
    </>
  );
}

/**
 * Status, owner and for, as the board's header and the search page draw them: on a wide screen each filter is a button that
 * opens its own choices, and on a phone one button opens all three. `facts` are what the status counts are counted from.
 */
export function FilterControls({ selected, choose, facts, owners, assignees }: { selected: Selection; choose: (next: Selection) => void; facts: Facts[]; owners: Person[]; assignees: Person[] }) {
  const t = useTranslations("filters");
  const [shown, setShown] = useState<FilterName | null>(null);
  const active = isActive(selected);
  const write = choose;
  const clearFilters = () => choose(none);
  const set = "before:bg-foreground/10";
  const choices: Record<FilterName, React.ReactNode> = {
    status: (
      <div role="group" aria-label={t("statusGroup")} className="flex flex-wrap justify-end">
        {STATUS_GROUPS.map((g) => (
          <button key={g} type="button" className={choice} aria-pressed={selected.status.includes(g)} aria-label={t(g)} data-tooltip={t(g)} onClick={() => write({ ...selected, status: flip(selected.status, g) })}>
            <StatusIcon group={g} className="size-6" />
            <span className="tabular-nums" data-testid={`count-${g}`}>{facts.filter((f) => f.status === g).length}</span>
          </button>
        ))}
      </div>
    ),
    owners: (
      <div role="group" aria-label={t("ownerGroup")} className="flex flex-wrap justify-end">
        {owners.map((p) => (
          <button key={p.id} type="button" className={choice} aria-pressed={selected.owners.includes(p.id)} aria-label={p.name} data-tooltip={p.name} onClick={() => write({ ...selected, owners: flip(selected.owners, p.id) })}>
            <Avatar name={p.name} url={p.avatar} size={28} />
          </button>
        ))}
      </div>
    ),
    assignees: (
      <div role="group" aria-label={t("assigneeGroup")} className="flex flex-wrap justify-end">
        {assignees.map((p) => (
          <button key={p.id} type="button" className={choice} aria-pressed={selected.assignees.includes(p.id)} aria-label={p.name} data-tooltip={p.name} onClick={() => write({ ...selected, assignees: flip(selected.assignees, p.id) })}>
            <Avatar name={p.name} url={p.avatar} size={28} />
          </button>
        ))}
        <button type="button" className={choice} aria-pressed={selected.assignees.includes(NOBODY)} aria-label={t("nobody")} data-tooltip={t("nobody")} onClick={() => write({ ...selected, assignees: flip(selected.assignees, NOBODY) })}>
          <Nobody />
        </button>
      </div>
    ),
  };
  const buttons = [
    ["status", t("status"), t("statusTip"), selected.status.length ? (
      <span className="flex">{selected.status.map((g) => <StatusIcon key={g} group={g} className={selected.status.length >= 3 ? "size-3.5" : selected.status.length === 2 ? "size-4" : "size-5"} />)}</span>
    ) : <PaperArt.Status className="size-6" />, selected.status.length],
    ["owners", t("owner"), t("ownerTip"), selected.owners.length ? <Faces ids={selected.owners} people={owners} /> : <OwnerMark />, selected.owners.length],
    ["assignees", t("for"), t("forTip"), selected.assignees.length ? <Faces ids={selected.assignees} people={assignees} /> : <TargetMark />, selected.assignees.length],
  ] as const;
  return (
    <>
      {active && (
        <button type="button" onClick={clearFilters} aria-label={t("clearAll")} data-tooltip={t("clearAll")} className={`${iconButton} !text-base max-sm:!hidden`}>✕</button>
      )}
      {buttons.map(([name, label, tip, mark, count]) => (
        <span key={name} className="contents max-sm:hidden">
          <button type="button" popoverTarget={`filter-${name}-menu`} onClick={(e) => placeUnder(`filter-${name}-menu`, e.currentTarget)} aria-label={label} data-tooltip={tip} data-testid={`filter-${name}`} className={`${iconButton} ${count ? set : ""}`}>
            {mark}
          </button>
          <div id={`filter-${name}-menu`} popover="auto" data-testid={`filter-${name}-menu`} className="note paper menu p-2 text-sm">
            {choices[name]}
          </div>
        </span>
      ))}
      <button type="button" popoverTarget="filters-menu" aria-label={active ? t("allOn") : t("all")} data-tooltip={t("all")} data-testid="filters-phone" className={`${iconButton} sm:!hidden ${active ? set : ""}`}>
        {active ? <PaperArt.FilterOn className="size-6" /> : <PaperArt.FilterOff className="size-6" />}
      </button>
      <div id="filters-menu" popover="auto" data-testid="filters" className="note paper menu w-72 p-3 text-sm">
        {/* One row of three buttons. Each opens its choices in place, under the row, and pressing it again closes them; all are closed at first. */}
        <div className="flex items-center gap-2" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setShown(null); }}>
          <div role="tablist" aria-label={t("status")} className="flex shrink-0 rounded-full bg-foreground/[0.08] p-0.5">
            {([
              ["status", t("statusGroup"), <StatusMark key="s" groups={selected.status} />],
              ["owners", t("ownerGroup"), selected.owners.length ? <Faces key="o" ids={selected.owners} people={owners} /> : <OwnerMark key="o" />],
              ["assignees", t("assigneeGroup"), selected.assignees.length ? <Faces key="a" ids={selected.assignees} people={assignees} /> : <TargetMark key="a" />],
            ] as const).map(([name, label, mark]) => (
              <button key={name} type="button" role="tab" aria-selected={shown === name} aria-label={label} data-tooltip={label} data-testid={`filter-tab-${name}`} onClick={() => setShown(shown === name ? null : name)} className={`${choice} ${shown === name ? "!bg-[#fffdf5] text-[#262420] shadow-sm" : ""}`}>
                {mark}
              </button>
            ))}
          </div>
          {/* What is chosen from sits beside the buttons, so the panel is one row. */}
          <div className="flex min-w-0 flex-1 justify-end">{shown && choices[shown]}</div>
          {active && (
            <button type="button" onClick={clearFilters} aria-label={t("clearAll")} data-tooltip={t("clearAll")} data-testid="filters-clear" className={`${iconButton} shrink-0 !text-base`}>✕</button>
          )}
        </div>
      </div>
    </>
  );
}

/** Shown on the board when the filters or the search leave nothing on it. While searching it offers every board. */
export function NoMatch({ facts, owners, assignees }: { facts: Facts[]; owners: Person[]; assignees: Person[] }) {
  const t = useTranslations("filters");
  const selected = usable(useSelection(), owners, assignees);
  const { board, text, hits } = useBoardSearch();
  const switchEverywhere = useSwitchEverywhere();
  const active = isActive(selected);
  if ((!active && !hits) || facts.some((f) => shows(f, selected, hits))) return null;
  return (
    <div data-testid="no-match" data-color="blue" className="note mx-auto mt-10 flex w-56 -rotate-1 flex-col items-center gap-2 p-6 text-center">
      <p className="font-hand text-2xl">{t("nothing")}</p>
      {active && <button type="button" className={quiet} onClick={clearFilters}>{t("clearAll")}</button>}
      {hits && <button type="button" onClick={() => switchEverywhere(true, text, board ?? "default")} data-testid="no-match-all" className={`${quiet} underline`}>{t("searchAll")}</button>}
    </div>
  );
}

