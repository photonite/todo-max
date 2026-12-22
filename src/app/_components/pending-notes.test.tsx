import type { ReactNode } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { Operation } from "@/lib/form-operations/operation-owner";

const mocks = vi.hoisted(() => ({
  values: [] as unknown[],
  cursor: 0,
  refreshing: false,
  refresh: vi.fn(),
  operations: [] as Operation[],
}));

vi.mock("react", async (importOriginal) => ({
  ...await importOriginal<typeof import("react")>(),
  useState: <T,>(initial: T) => {
    const index = mocks.cursor++;
    if (index >= mocks.values.length) mocks.values.push(initial);
    return [
      mocks.values[index] as T,
      (value: T | ((prev: T) => T)) => {
        mocks.values[index] = typeof value === "function" ? (value as (prev: T) => T)(mocks.values[index] as T) : value;
      },
    ];
  },
  useMemo: <T,>(fn: () => T) => fn(),
  useCallback: <T,>(fn: T) => fn,
  createContext: <T,>(initial: T) => ({ Provider: ({ value, children }: { value: T; children: ReactNode }) => ({ value, children }), _default: initial }),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
vi.mock("./fetch-activity", () => ({
  useTrackedTransition: () => [
    mocks.refreshing,
    (fn: () => void) => {
      mocks.refreshing = true;
      fn();
    },
  ] as const,
}));
vi.mock("./operation-provider", () => ({
  useOperations: () => mocks.operations,
}));

import { PendingNotesProvider } from "./pending-notes";

function render() {
  mocks.cursor = 0;
  const element = PendingNotesProvider({ children: null }) as unknown as { props: { value: { dirty: ReadonlyMap<string, Record<string, unknown>>; patch: (todoId: string, opId: number, fields: Record<string, unknown>) => void; landDirty: (opId: number, refresh?: boolean) => void; dropDirty: (opId: number) => void } } };
  return element.props.value;
}

beforeEach(() => {
  mocks.values = [];
  mocks.cursor = 0;
  mocks.refreshing = false;
  mocks.refresh.mockReset();
  mocks.operations = [];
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
});
