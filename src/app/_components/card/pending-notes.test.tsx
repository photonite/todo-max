import type { ReactNode } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { Operation } from "../../../lib/form-operations/operation-owner";

const mocks = vi.hoisted(() => ({
  values: [] as unknown[],
  cursor: 0,
  effectCursor: 0,
  queue: [] as { slot: number; fn: () => void; deps?: unknown[] }[],
  seen: new Map<number, unknown[]>(),
  wrote: false,
  refreshing: false,
  refresh: vi.fn(),
  operations: [] as Operation[],
  accountId: "alice" as string | null,
}));

vi.mock("react", async (importOriginal) => ({
  ...await importOriginal<typeof import("react")>(),
  useState: <T,>(initial: T) => {
    const index = mocks.cursor++;
    if (index >= mocks.values.length) mocks.values.push(initial);
    return [
      mocks.values[index] as T,
      (value: T | ((prev: T) => T)) => {
        const next = typeof value === "function" ? (value as (prev: T) => T)(mocks.values[index] as T) : value;
        if (!Object.is(next, mocks.values[index])) mocks.wrote = true;
        mocks.values[index] = next;
      },
    ];
  },
  useRef: <T,>(initial: T) => {
    const index = mocks.cursor++;
    if (index >= mocks.values.length) mocks.values.push({ current: initial });
    return mocks.values[index] as { current: T };
  },
  useMemo: <T,>(fn: () => T) => fn(),
  useCallback: <T,>(fn: T) => fn,
  useLayoutEffect: (fn: () => void, deps?: unknown[]) => { mocks.queue.push({ slot: mocks.effectCursor++, fn, deps }); },
  createContext: <T,>(initial: T) => ({ Provider: ({ value, children }: { value: T; children: ReactNode }) => ({ value, children }), _default: initial }),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
vi.mock("@/app/_components/saving/fetch-activity", () => ({
  useTrackedTransition: () => [
    mocks.refreshing,
    (fn: () => void) => {
      mocks.refreshing = true;
      fn();
    },
  ] as const,
}));
vi.mock("@/app/_components/saving/operation-provider", () => ({
  useOperations: () => mocks.operations,
  useOperationOwner: () => ({ getAccountId: () => mocks.accountId }),
}));

import { PendingNotesProvider } from "./pending-notes";

// Renders like React does: a render that sets state while rendering is thrown away and redone, and only then do effects run, once their dependencies have changed.
function settle<T>(run: () => T): T {
  let result!: T;
  for (let pass = 0; pass < 10; pass++) {
    mocks.cursor = 0;
    mocks.effectCursor = 0;
    mocks.queue = [];
    mocks.wrote = false;
    result = run();
    if (!mocks.wrote) break;
  }
  for (const { slot, fn, deps } of mocks.queue) {
    const before = mocks.seen.get(slot);
    if (deps && before && deps.length === before.length && deps.every((d, i) => Object.is(d, before[i]))) continue;
    if (deps) mocks.seen.set(slot, deps);
    fn();
  }
  return result;
}

function render() {
  const element = settle(() => PendingNotesProvider({ children: null })) as unknown as {
    props: {
      value: {
        dirty: ReadonlyMap<string, Record<string, unknown>>;
        dirtyOf: (todoId: string, board?: string | null) => Record<string, unknown> | undefined;
        patch: (todoId: string, opId: number, fields: Record<string, unknown>, board?: string | null) => void;
        landDirty: (opId: number, refresh?: boolean) => void;
        dropDirty: (opId: number) => void;
      };
    };
  };
  return element.props.value;
}

beforeEach(() => {
  mocks.values = [];
  mocks.seen = new Map();
  mocks.cursor = 0;
  mocks.refreshing = false;
  mocks.refresh.mockReset();
  mocks.operations = [];
  mocks.accountId = "alice";
});

describe("PendingNotesProvider dirty card overlay", () => {
  test("merges concurrent patches on the same card, reverts only a failed op, and holds landed patches until refresh ends", () => {
    mocks.operations = [
      { id: 1, scope: "todo:a", label: "Edit", status: "pending" },
      { id: 2, scope: "todo-look:a", label: "Style", status: "pending" },
    ];
    let api = render();
    api.patch("a", 1, { title: "New title" });
    api.patch("a", 2, { color: "pink" });
    api = render();
    expect(api.dirty.get("a")).toEqual({ title: "New title", color: "pink" });

    // Op 1 fails: only title reverts; op 2's color remains dirty.
    mocks.operations = [
      { id: 1, scope: "todo:a", label: "Edit", status: "failed", error: "Rejected" },
      { id: 2, scope: "todo-look:a", label: "Style", status: "pending" },
    ];
    api.dropDirty(1);
    api = render();
    expect(api.dirty.get("a")).toEqual({ color: "pink" });

    // Op 2 succeeds and starts refresh: color stays dirty while refreshing is true.
    mocks.operations = [{ id: 2, scope: "todo-look:a", label: "Style", status: "succeeded" }];
    api.landDirty(2);
    api = render();
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    expect(api.dirty.get("a")).toEqual({ color: "pink" });

    // Once refresh commits, the dirty overlay clears cleanly.
    mocks.refreshing = false;
    api = render();
    expect(api.dirty.get("a")).toBeUndefined();
  });

  test("does not re-mark a previously landed card as dirty when a later card refreshes", () => {
    mocks.operations = [{ id: 10, scope: "todo:a", label: "Edit A", status: "pending" }];
    let api = render();
    api.patch("a", 10, { title: "Updated A" });
    mocks.operations = [{ id: 10, scope: "todo:a", label: "Edit A", status: "succeeded" }];
    api.landDirty(10);
    api = render();
    expect(api.dirty.get("a")).toEqual({ title: "Updated A" });

    // Confirming refresh finishes -> card A is pruned permanently.
    mocks.refreshing = false;
    api = render();
    expect(api.dirty.get("a")).toBeUndefined();

    // Later, card B updates and refreshes -> card A must stay clean.
    mocks.operations = [{ id: 11, scope: "todo:b", label: "Edit B", status: "pending" }];
    api.patch("b", 11, { title: "Updated B" });
    mocks.operations = [{ id: 11, scope: "todo:b", label: "Edit B", status: "succeeded" }];
    api.landDirty(11);
    api = render();
    expect(api.dirty.get("a")).toBeUndefined();
    expect(api.dirty.get("b")).toEqual({ title: "Updated B" });
  });

  test("keeps deferred landed patches visible until a later save finishes or fails, and clears landed entries on account switch", () => {
    mocks.operations = [
      { id: 20, scope: "todo-look:a", label: "Color", status: "pending" },
      { id: 21, scope: "todo-look:a", label: "Paper", status: "pending" },
    ];
    let api = render();
    api.patch("a", 20, { color: "pink" });
    api.patch("a", 21, { paper: "polka" });
    // Color succeeds while paper is still pending -> refresh deferred, color stays visible.
    mocks.operations = [
      { id: 20, scope: "todo-look:a", label: "Color", status: "succeeded" },
      { id: 21, scope: "todo-look:a", label: "Paper", status: "pending" },
    ];
    api.landDirty(20, false);
    api = render();
    expect(mocks.refresh).not.toHaveBeenCalled();
    expect(api.dirty.get("a")).toEqual({ color: "pink", paper: "polka" });

    // Paper fails -> drops paper and triggers confirming refresh for color.
    mocks.operations = [{ id: 21, scope: "todo-look:a", label: "Paper", status: "failed", error: "No" }];
    api.dropDirty(21);
    api = render();
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    expect(api.dirty.get("a")).toEqual({ color: "pink" });

    // Account switch while refreshing clears landed dirty entries immediately.
    mocks.accountId = "bob";
    mocks.operations = [];
    api = render();
    expect(api.dirty.size).toBe(0);
  });

  test("clears dirty entries when operations are cleared on account switch", () => {
    mocks.operations = [{ id: 3, scope: "todo:b", label: "Edit", status: "pending" }];
    let api = render();
    api.patch("b", 3, { title: "Alice edit" });
    api = render();
    expect(api.dirty.get("b")).toEqual({ title: "Alice edit" });

    mocks.operations = [];
    api = render();
    expect(api.dirty.size).toBe(0);
  });

  test("scopes board-specific dirty fields by board and releases deferred entries across cards on refresh", () => {
    mocks.operations = [
      { id: 30, scope: "todo-pin:a", label: "Pin A", status: "pending" },
      { id: 31, scope: "todo:a", label: "Edit A", status: "pending" },
      { id: 32, scope: "todo:b", label: "Edit B", status: "pending" },
    ];
    let api = render();
    api.patch("a", 30, { pinned: false }, "board-1");
    api.patch("a", 31, { title: "Global title" });
    api = render();
    // On board-1: both global title and board-1 pinned apply.
    expect(api.dirtyOf("a", "board-1")).toEqual({ pinned: false, title: "Global title" });
    // On board-2 / personal: only global title applies.
    expect(api.dirtyOf("a", "board-2")).toEqual({ title: "Global title" });
    expect(api.dirtyOf("a", null)).toEqual({ title: "Global title" });

    // Defer card A's pin landing, then land card B with a refresh -> both clear when refresh commits.
    mocks.operations = [
      { id: 30, scope: "todo-pin:a", label: "Pin A", status: "succeeded" },
      { id: 32, scope: "todo:b", label: "Edit B", status: "succeeded" },
    ];
    api.landDirty(30, false);
    api.patch("b", 32, { title: "Card B" });
    api.landDirty(32, true);
    api = render();
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
    mocks.refreshing = false;
    api = render();
    expect(api.dirtyOf("a", "board-1")).toBeUndefined();
    expect(api.dirtyOf("b", null)).toBeUndefined();
  });
});
