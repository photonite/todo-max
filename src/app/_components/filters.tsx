"use client";

import { useState, useSyncExternalStore } from "react";
import { isActive, matches, none, NOBODY, STATUS_GROUPS, type Facts, type Selection, type StatusGroup } from "@/lib/todos/filters";
import type { Person } from "@/lib/todos/view";
import { Avatar } from "./avatar";
import { iconButton, quiet } from "./buttons";
import { Icon, type IconName } from "./icon";
import { useTranslations } from "next-intl";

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
const useSelection = () => useSyncExternalStore(subscribe, read, () => none);
/** Whether any filter is on, so a note could be hiding. */
export const useFiltering = () => isActive(useSelection());

/** The selection, without anyone who is no longer on the board: they could not be unselected. */
function usable(selected: Selection, owners: Person[], assignees: Person[]): Selection {
  return {
    status: selected.status,
    owners: selected.owners.filter((id) => owners.some((p) => p.id === id)),
    assignees: selected.assignees.filter((id) => id === NOBODY || assignees.some((p) => p.id === id)),
  };
}

const statuses: Record<StatusGroup, { icon: IconName }> = {
  todo: { icon: "🗒️" },
  doing: { icon: "✍️" },
  done: { icon: "✅" },
  note: { icon: "📝" },
};

const flip = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
const choice = "relative flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2 motion-safe:transition hover:bg-foreground/[0.07] aria-pressed:bg-foreground/[0.09] aria-pressed:ring-2 aria-pressed:ring-current/60";
/** The statuses chosen, drawn small enough to fit side by side; the plain note when none is chosen. */
export function StatusMark({ groups }: { groups: StatusGroup[] }) {
  if (!groups.length) return <Icon e="🗒️" className="text-2xl" />;
  return <span className="flex">{groups.map((g) => <Icon key={g} e={statuses[g].icon} className={groups.length >= 3 ? "!text-sm" : groups.length === 2 ? "!text-lg" : "text-2xl"} />)}</span>;
}

/** Who made it, and who it is for: the same two drawings on the buttons and over their choices. */
export const OwnerMark = () => <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><circle cx="12" cy="8" r="3.75" /><path d="M4.500 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500" /></svg>;
export const TargetMark = () => <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><circle cx="12" cy="12" r="8.500" /><circle cx="12" cy="12" r="4.500" /><circle cx="12" cy="12" r="1" fill="currentColor" /></svg>;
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

/** `embedded` draws only the panel, to sit inside another popover; the buttons that opened it are the other control's. */
export function Filters({ facts, owners, assignees, embedded }: { facts: Facts[]; owners: Person[]; assignees: Person[]; embedded?: boolean }) {
  const t = useTranslations("filters");
  const [shown, setShown] = useState<"status" | "owners" | "assignees" | null>(null);
  const selected = usable(useSelection(), owners, assignees);
  const active = isActive(selected);
  const hidden = facts.filter((f) => !matches(f, selected));
  if (!facts.length) return null;
  const trigger = `${iconButton} max-sm:!hidden`;
  const set = "before:bg-foreground/10";
  return (
    <>
      {hidden.length > 0 && (
        <style>{`${hidden.map((f) => `[data-testid=todo][data-id="${f.id}"]`).join(",")}{display:none}${active ? "[data-testid=all-done]{display:none}" : ""}`}</style>
      )}
      {!embedded && (
        <>
      {active && (
        <button type="button" onClick={clearFilters} aria-label={t("clearAll")} data-tooltip={t("clearAll")} className={`${iconButton} !text-base max-sm:!hidden`}>✕</button>
      )}
      <button type="button" popoverTarget="filters-menu" aria-label={t("status")} data-tooltip={t("statusTip")} className={`${trigger} ${selected.status.length ? set : ""}`}>
        {selected.status.length ? (
          <span className="flex text-xl">{selected.status.map((g) => <Icon key={g} e={statuses[g].icon} className={selected.status.length === 3 ? "!text-sm" : selected.status.length === 2 ? "!text-base" : ""} />)}</span>
        ) : (
          <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16" rx="3.500" /><path d="M8.500 12.500l2.500 2.500 4.500-5" /></svg>
        )}
      </button>
      <button type="button" popoverTarget="filters-menu" aria-label={t("owner")} data-tooltip={t("ownerTip")} className={`${trigger} ${selected.owners.length ? set : ""}`}>
        {selected.owners.length ? <Faces ids={selected.owners} people={owners} /> : (
          <OwnerMark />
        )}
      </button>
      <button type="button" popoverTarget="filters-menu" aria-label={t("for")} data-tooltip={t("forTip")} className={`${trigger} ${selected.assignees.length ? set : ""}`}>
        {selected.assignees.length ? <Faces ids={selected.assignees} people={assignees} /> : (
          <TargetMark />
        )}
      </button>
      <button type="button" popoverTarget="filters-menu" aria-label={active ? t("allOn") : t("all")} data-tooltip={t("all")} data-testid="filters-phone" className={`${iconButton} sm:!hidden ${active ? set : ""}`}>
        <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round"><path d="M4 5h16l-6 7.500V19l-4-2v-4.500Z" /></svg>
      </button>
        </>
      )}
      <div {...(!embedded && { id: "filters-menu", popover: "auto" })} data-testid="filters" className={embedded ? "p-1 text-sm" : "note paper menu w-72 p-3 text-sm"}>
        {/* One row of three buttons. Each opens its choices in place, under the row, and pressing it again closes them; all are closed at first. A dot says which have something chosen. */}
        <div className="flex items-center gap-2" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setShown(null); }}>
        <div role="tablist" aria-label={t("status")} className="flex shrink-0 rounded-full bg-foreground/[0.08] p-0.5">
          {([
            ["status", t("statusGroup"), <StatusMark key="s" groups={selected.status} />, selected.status.length],
            ["owners", t("ownerGroup"), selected.owners.length ? <Faces key="o" ids={selected.owners} people={owners} /> : <OwnerMark key="o" />, selected.owners.length],
            ["assignees", t("assigneeGroup"), selected.assignees.length ? <Faces key="a" ids={selected.assignees} people={assignees} /> : <TargetMark key="a" />, selected.assignees.length],
          ] as const).map(([name, label, mark]) => (
            <button key={name} type="button" role="tab" aria-selected={shown === name} aria-label={label} data-tooltip={label} data-testid={`filter-tab-${name}`} onClick={() => setShown(shown === name ? null : name)} className={`${choice} ${shown === name ? "!bg-[#fffdf5] text-[#262420] shadow-sm" : ""}`}>
              {mark}
            </button>
          ))}
        </div>
        {/* What is chosen from sits beside the buttons, so the panel is one row. */}
        <div className="flex min-w-0 flex-1 justify-end">
        {shown === "status" && (
          <div role="group" aria-label={t("statusGroup")} className="flex flex-wrap justify-end">
            {STATUS_GROUPS.map((g) => (
              <button key={g} type="button" className={choice} aria-pressed={selected.status.includes(g)} aria-label={t(g)} data-tooltip={t(g)} onClick={() => write({ ...selected, status: flip(selected.status, g) })}>
                <Icon e={statuses[g].icon} className="text-2xl" />
                <span className="tabular-nums" data-testid={`count-${g}`}>{facts.filter((f) => f.status === g).length}</span>
              </button>
            ))}
          </div>
        )}
        {shown === "owners" && (
          <div role="group" aria-label={t("ownerGroup")} className="flex flex-wrap justify-end">
            {owners.map((p) => (
              <button key={p.id} type="button" className={choice} aria-pressed={selected.owners.includes(p.id)} aria-label={p.name} data-tooltip={p.name} onClick={() => write({ ...selected, owners: flip(selected.owners, p.id) })}>
                <Avatar name={p.name} url={p.avatar} size={28} />
              </button>
            ))}
          </div>
        )}
        {shown === "assignees" && (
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
        )}
        </div>
        </div>
        {active && (
          <div className="mt-2 flex justify-end">
            <button type="button" className={quiet} onClick={clearFilters}>{t("clear")}</button>
          </div>
        )}
      </div>
    </>
  );
}

/** Shown on the board when the filters leave nothing on it. */
export function NoMatch({ facts, owners, assignees }: { facts: Facts[]; owners: Person[]; assignees: Person[] }) {
  const t = useTranslations("filters");
  const selected = usable(useSelection(), owners, assignees);
  if (!isActive(selected) || facts.some((f) => matches(f, selected))) return null;
  return (
    <div data-testid="no-match" data-color="blue" className="note mx-auto mt-10 flex w-56 -rotate-1 flex-col items-center gap-2 p-6 text-center">
      <p className="font-hand text-2xl">{t("nothing")}</p>
      <button type="button" className={quiet} onClick={clearFilters}>{t("clearAll")}</button>
    </div>
  );
}
