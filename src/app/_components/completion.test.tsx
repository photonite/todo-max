import { isValidElement, type ReactElement, type ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { SaveOutcome } from "@/lib/form-operations/operation-owner";
import type { Todo } from "@/lib/todos/view";

type After = (result: SaveOutcome<unknown> | { status: "account-changed" }) => void;

const mocks = vi.hoisted(() => ({
  values: [] as unknown[],
  cursor: 0,
  refreshing: false,
  refresh: vi.fn(),
  lastSave: undefined as undefined | { refresh?: boolean; after?: After },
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
  useRef: <T,>(initial: T) => {
    const index = mocks.cursor++;
    if (index >= mocks.values.length) mocks.values.push({ current: initial });
    return mocks.values[index] as { current: T };
  },
  useMemo: <T,>(fn: () => T) => fn(),
  useCallback: <T,>(fn: T) => fn,
  useEffect: () => {},
  useTransition: () => [
    mocks.refreshing,
    (fn: () => void) => {
      mocks.refreshing = true;
      fn();
    },
  ],
  createContext: <T,>(initial: T) => ({ Provider: ({ value, children }: { value: T; children: ReactNode }) => ({ value, children }), _default: initial }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
vi.mock("next-intl", () => ({ useLocale: () => "en", useTranslations: () => (key: string) => key }));
vi.mock("./use-background-save", () => ({
  useBackgroundSave: () => (options: { refresh?: boolean; after?: After }) => {
    mocks.lastSave = options;
    return { id: 1, settled: new Promise(() => {}) };
  },
}));

import { CompletionProvider } from "./completion";

type ProviderValue = { crossing: ReadonlySet<string>; toggle: (todo: Todo, delay?: number) => void };
type Element = ReactElement<{ value?: ProviderValue; children?: ReactNode; onClick?: () => void }>;

function render() {
  mocks.cursor = 0;
  const root = CompletionProvider({ children: null }) as unknown as { props: { value: ProviderValue; children: ReactNode } };
  return root.props;
}

function findUndo(node: ReactNode): (() => void) | undefined {
  if (Array.isArray(node)) return node.map(findUndo).find(Boolean);
  if (!isValidElement(node)) return undefined;
  const el = node as Element;
  if (el.type === "button" && el.props.onClick) return el.props.onClick;
  return findUndo(el.props.children);
}

const todo = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Pack tent",
  status: "open",
  subtasks: { total: 0, done: 0 },
} as Todo;

beforeEach(() => {
  vi.useFakeTimers();
  mocks.values = [];
  mocks.cursor = 0;
  mocks.refreshing = false;
  mocks.refresh.mockClear();
  mocks.lastSave = undefined;
});

afterEach(() => vi.useRealTimers());

test("keeps a completed todo crossed out until the quiet refresh finishes", () => {
  const first = render();
  first.value.toggle(todo);
  vi.runAllTimers();
  expect(render().value.crossing.has(todo.id)).toBe(true);
  expect(mocks.lastSave?.refresh).toBe(false);

  // Save finishes while the board refresh is still running: stays crossed out.
  mocks.lastSave!.after!({ status: "succeeded", value: undefined });
  expect(mocks.refresh).toHaveBeenCalledOnce();
  expect(mocks.refreshing).toBe(true);
  expect(render().value.crossing.has(todo.id)).toBe(true);

  // Refresh completes: released from crossing.
  mocks.refreshing = false;
  render();
  expect(render().value.crossing.has(todo.id)).toBe(false);
});

test("releases a todo immediately when saving fails or undo is clicked", () => {
  render().value.toggle(todo);
  vi.runAllTimers();
  mocks.lastSave!.after!({ status: "failed", error: "boom" });
  expect(render().value.crossing.has(todo.id)).toBe(false);

  render().value.toggle(todo);
  vi.runAllTimers();
  mocks.lastSave!.after!({ status: "succeeded", value: undefined });
  const undo = findUndo(render().children);
  expect(undo).toBeDefined();
  undo!();
  expect(render().value.crossing.has(todo.id)).toBe(false);
});
