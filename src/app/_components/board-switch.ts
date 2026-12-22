import { useSyncExternalStore } from "react";

export type SwitchPerson = { id: string; name: string; avatar: string | null; owner: boolean; admin?: boolean; you?: boolean };

/** The board being switched to, as far as the board being left already knows: shown at once, before the new page arrives. */
export type SwitchTarget = {
  id: string | null;
  href: string;
  name: string;
  color: string;
  surface: string;
  tint: string;
  shared: boolean;
  editable: boolean;
  /** Up to six open note colors and the open note count, matching the board's mini preview. */
  colors?: string[];
  count?: number;
  /** Members of a shared board, so its people tags hold the exact space above the placeholders. */
  people?: SwitchPerson[];
};

let target: SwitchTarget | null = null;
let shown = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function setSwitchTarget(next: SwitchTarget | null) {
  if (target === next) return;
  target = next;
  if (!next) shown = false;
  notify();
}

export function setSwitchShown(next: boolean) {
  if (shown === next) return;
  shown = next;
  notify();
}

export function getSwitchTarget() {
  return target;
}

export function getSwitchShown() {
  return shown;
}

export function useSwitchTarget() {
  return useSyncExternalStore(subscribe, getSwitchTarget, () => null);
}

export function useSwitchShown() {
  return useSyncExternalStore(subscribe, getSwitchShown, () => false);
}
