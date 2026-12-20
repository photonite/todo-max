import { useSyncExternalStore } from "react";

/** The board being switched to, as far as the board being left already knows: shown at once, before the new page arrives. */
export type SwitchTarget = { name: string; color: string; surface: string; tint: string };

let target: SwitchTarget | null = null;
const listeners = new Set<() => void>();

export function setSwitchTarget(next: SwitchTarget | null) {
  target = next;
  listeners.forEach((listener) => listener());
}

export function useSwitchTarget() {
  return useSyncExternalStore((listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => target, () => null);
}
