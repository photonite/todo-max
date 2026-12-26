import { isValidElement, type ReactElement, type ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { SaveOutcome } from "../../../lib/form-operations/operation-owner";
import type { Todo } from "../../../lib/todos/view";

type After = (result: SaveOutcome<unknown> | { status: "account-changed" }) => void;
type SavedCall = { refresh?: boolean; after?: After };

const mocks = vi.hoisted(() => ({
  values: [] as unknown[],
  cursor: 0,
  effectCursor: 0,
  queue: [] as { slot: number; fn: () => void; deps?: unknown[] }[],
  seen: new Map<number, unknown[]>(),
  wrote: false,
  refreshing: false,
  refresh: vi.fn(),
  saves: [] as SavedCall[],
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
  useEffect: (fn: () => void, deps?: unknown[]) => { mocks.queue.push({ slot: mocks.effectCursor++, fn, deps }); },
  useLayoutEffect: (fn: () => void, deps?: unknown[]) => { mocks.queue.push({ slot: mocks.effectCursor++, fn, deps }); },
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
vi.mock("@/app/_components/saving/operation-provider", () => ({
  useOperationOwner: () => ({ getAccountId: () => "alice", subscribe: () => () => {} }),
}));
vi.mock("@/app/_components/saving/use-background-save", () => ({
  useBackgroundSave: () => (options: SavedCall) => {
    mocks.saves.push(options);
    return { id: mocks.saves.length, settled: new Promise(() => {}) };
  },
}));

import { CompletionProvider } from "./completion";

type ProviderValue = { crossing: ReadonlySet<string>; reopening: ReadonlySet<string>; toggle: (todo: Todo, delay?: number) => void };
type Element = ReactElement<{ value?: ProviderValue; children?: ReactNode; onClick?: () => void }>;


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
  const root = settle(() => CompletionProvider({ children: null })) as unknown as { props: { value: ProviderValue; children: ReactNode } };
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
  mocks.seen = new Map();
  mocks.cursor = 0;
  mocks.refreshing = false;
  mocks.refresh.mockClear();
  mocks.saves = [];
});

afterEach(() => vi.useRealTimers());

test("shows the undo toast immediately and cancels the save if undone before delay", () => {
  render().value.toggle(todo, 600);
  const view = render();
  expect(view.value.crossing.has(todo.id)).toBe(true);
  const undo = findUndo(view.children);
  expect(undo).toBeDefined();
  expect(mocks.saves).toHaveLength(0);

  undo!();
  vi.runAllTimers();
  expect(mocks.saves).toHaveLength(0);
  expect(render().value.crossing.has(todo.id)).toBe(false);
});

test("keeps a completed todo crossed out until the quiet refresh finishes", () => {
  render().value.toggle(todo);
  vi.runAllTimers();
  expect(mocks.saves[0]?.refresh).toBe(false);

  // Save finishes while the board refresh is still running: stays crossed out.
  mocks.saves[0].after!({ status: "succeeded", value: undefined });
  expect(mocks.refresh).toHaveBeenCalledOnce();
  expect(mocks.refreshing).toBe(true);
  expect(render().value.crossing.has(todo.id)).toBe(true);

  // Refresh completes: released from crossing.
  mocks.refreshing = false;
  render();
  expect(render().value.crossing.has(todo.id)).toBe(false);
});

test("queues undo when clicked while the done save is still in flight", () => {
  render().value.toggle(todo);
  vi.runAllTimers();
  expect(mocks.saves).toHaveLength(1);

  const undo = findUndo(render().children);
  expect(undo).toBeDefined();
  undo!();
  expect(render().value.crossing.has(todo.id)).toBe(false);
  expect(mocks.saves).toHaveLength(1);

  // Once the done save lands, undo is sent immediately instead of refreshing as done.
  mocks.saves[0].after!({ status: "succeeded", value: undefined });
  expect(mocks.refresh).not.toHaveBeenCalled();
  expect(mocks.saves).toHaveLength(2);
});

test("releases a todo and replaces the undo toast when saving fails", () => {
  render().value.toggle(todo);
  vi.runAllTimers();
  mocks.saves[0].after!({ status: "failed", error: "boom" });
  const view = render();
  expect(view.value.crossing.has(todo.id)).toBe(false);
  expect(findUndo(view.children)).toBeUndefined();
});

test("marks a done todo as reopening until refresh finishes, and reverts on failure", () => {
  const doneTodo = { ...todo, status: "done", members: [] } as unknown as Todo;
  render().value.toggle(doneTodo);
  expect(render().value.reopening.has(todo.id)).toBe(true);
  vi.runAllTimers();
  expect(mocks.saves).toHaveLength(1);
  expect(mocks.saves[0].refresh).toBe(false);

  // Save finishes while refresh is running: stays unchecked in reopening.
  mocks.saves[0].after!({ status: "succeeded", value: undefined });
  expect(mocks.refresh).toHaveBeenCalledOnce();
  expect(render().value.reopening.has(todo.id)).toBe(true);

  // Refresh completes: released.
  mocks.refreshing = false;
  render();
  expect(render().value.reopening.has(todo.id)).toBe(false);

  // Reopen failure reverts immediately.
  render().value.toggle(doneTodo);
  vi.runAllTimers();
  expect(render().value.reopening.has(todo.id)).toBe(true);
  mocks.saves[1].after!({ status: "failed", error: "boom" });
  expect(render().value.reopening.has(todo.id)).toBe(false);
});

test("allows toggling check and uncheck rapidly without waiting for saves", () => {
  const openTodo = { ...todo, members: [] } as unknown as Todo;
  const doneTodo = { ...todo, status: "done", members: [] } as unknown as Todo;
  // Open -> check -> uncheck within debounce (even with delay=0): sends nothing.
  render().value.toggle(openTodo, 0);
  expect(render().value.crossing.has(todo.id)).toBe(true);
  render().value.toggle(openTodo, 0);
  vi.runAllTimers();
  expect(mocks.saves).toHaveLength(0);
  expect(render().value.crossing.has(todo.id)).toBe(false);
  expect(render().value.reopening.has(todo.id)).toBe(false);

  // Done -> uncheck -> re-check within debounce: sends nothing.
  render().value.toggle(doneTodo, 0);
  expect(render().value.reopening.has(todo.id)).toBe(true);
  render().value.toggle(doneTodo, 0);
  vi.runAllTimers();
  expect(mocks.saves).toHaveLength(0);
  expect(render().value.crossing.has(todo.id)).toBe(false);
  expect(render().value.reopening.has(todo.id)).toBe(false);

  // Check, let save start, then uncheck while in flight: queues reopen and ignores stale done settlement.
  render().value.toggle(openTodo, 0);
  vi.runAllTimers();
  expect(mocks.saves).toHaveLength(1);
  render().value.toggle(openTodo, 0);
  vi.runAllTimers();
  expect(mocks.saves).toHaveLength(2);
  expect(render().value.crossing.has(todo.id)).toBe(false);
  expect(render().value.reopening.has(todo.id)).toBe(true);

  // Stale "done" save settles: does not flip back to crossing or refresh prematurely.
  mocks.saves[0].after!({ status: "succeeded", value: undefined });
  expect(render().value.reopening.has(todo.id)).toBe(true);
  expect(mocks.refresh).not.toHaveBeenCalled();

  // Reopen save settles: triggers refresh and holds until refresh finishes.
  mocks.saves[1].after!({ status: "succeeded", value: undefined });
  expect(mocks.refresh).toHaveBeenCalledOnce();
  expect(render().value.reopening.has(todo.id)).toBe(true);
});
