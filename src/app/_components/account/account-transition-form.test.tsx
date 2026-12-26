import { isValidElement, type ReactElement, type ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { OperationOwner, type SaveOutcome } from "../../../lib/form-operations/operation-owner";

const mocks = vi.hoisted(() => ({
  values: [] as unknown[],
  cursor: 0,
  owner: undefined as OperationOwner | undefined,
}));

vi.mock("react", async (importOriginal) => ({
  ...await importOriginal<typeof import("react")>(),
  useState: <T,>(initial: T) => {
    const index = mocks.cursor++;
    if (index >= mocks.values.length) mocks.values.push(initial);
    return [mocks.values[index] as T, (value: T) => { mocks.values[index] = value; }];
  },
  useRef: <T,>(initial: T) => {
    const index = mocks.cursor++;
    if (index >= mocks.values.length) mocks.values.push({ current: initial });
    return mocks.values[index] as { current: T };
  },
}));
vi.mock("react-dom", () => ({ createPortal: (node: ReactNode) => node }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/app/_components/saving/operation-provider", () => ({ useOperationOwner: () => mocks.owner }));

import { AccountTransitionForm } from "./account-transition-form";
import { ConfirmNote } from "@/app/_components/ui/confirm-note";

type Props = {
  children?: ReactNode;
  action?: () => Promise<void>;
  onSubmit?: (event: { preventDefault: () => void }) => void;
  onClick?: () => void;
  confirmLabel?: string;
  stayLabel?: string;
  onConfirm?: () => void;
  onStay?: () => void;
  disabled?: boolean;
};

function elements(node: ReactNode): ReactElement<Props>[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement<Props>(node)) return [];
  return [node, ...elements(node.props.children)];
}

function render(transition: "sign-out" | "switch-todo" | "switch-board" = "sign-out") {
  mocks.cursor = 0;
  return elements(AccountTransitionForm({
    action: vi.fn(async () => {}),
    transition,
    token: transition === "sign-out" ? undefined : "test-token",
    className: "",
    children: "submit",
  }));
}

function submit(nodes: ReactElement<Props>[]) {
  const form = nodes.find((node) => node.type === "form");
  if (!form?.props.onSubmit) throw new Error("Missing account transition form.");
  const preventDefault = vi.fn();
  form.props.onSubmit({ preventDefault });
  expect(preventDefault).toHaveBeenCalledOnce();
}

function click(nodes: ReactElement<Props>[], label: string) {
  const note = nodes.find((node) => node.type === ConfirmNote);
  if (note && note.props.confirmLabel === label && note.props.onConfirm) return note.props.onConfirm();
  if (note && note.props.stayLabel === label && note.props.onStay) return note.props.onStay();
  const button = nodes.find((node) => node.type === "button" && node.props.children === label);
  if (!button?.props.onClick) throw new Error(`Missing ${label} button.`);
  button.props.onClick();
}

beforeEach(() => {
  mocks.values = [];
  mocks.cursor = 0;
  mocks.owner = new OperationOwner(() => ({ accountId: "alice", accessToken: "token", expiresAt: Date.now() + 60_000 }));
  mocks.owner.setAccount("alice");
  vi.stubGlobal("document", { body: {} });
  vi.stubGlobal("window", { location: { assign: vi.fn(), reload: vi.fn() } });
});

afterEach(() => vi.unstubAllGlobals());

test("staying keeps pending work and does not change accounts", async () => {
  const send = vi.fn(() => new Promise<SaveOutcome<void>>(() => {}));
  mocks.owner!.start({ scope: "note", label: "Note", authenticationError: "Sign in", send });
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  submit(render());
  expect(render().some((node) => node.type === ConfirmNote)).toBe(true);
  click(render(), "stay");
  expect(render().some((node) => node.type === ConfirmNote)).toBe(false);
  expect(mocks.owner!.getSnapshot()).toHaveLength(1);
  expect(fetch).not.toHaveBeenCalled();
});

test("keeps the original server action on the form", () => {
  const action = vi.fn(async () => {});
  mocks.cursor = 0;
  const nodes = elements(AccountTransitionForm({ action, transition: "sign-out", className: "", children: "submit" }));
  expect(nodes.find((node) => node.type === "form")?.props.action).toBe(action);
});

test("confirmed sign-out proceeds during a stalled save and ignores its late result", async () => {
  let finish!: (value: SaveOutcome<void>) => void;
  const send = vi.fn(() => new Promise<SaveOutcome<void>>((resolve) => { finish = resolve; }));
  const operation = mocks.owner!.start({ scope: "note", label: "Note", snapshot: { title: "draft" }, authenticationError: "Sign in", send });
  await Promise.resolve();
  const fetch = vi.fn(async () => new Response(JSON.stringify({ destination: "/login" }), { status: 200 }));
  vi.stubGlobal("fetch", fetch);
  submit(render());
  click(render(), "continue");
  await vi.waitFor(() => expect(window.location.assign).toHaveBeenCalledWith("/login"));
  expect(fetch).toHaveBeenCalledOnce();
  expect(mocks.owner!.getSnapshot()).toEqual([]);
  finish({ status: "succeeded", value: undefined });
  expect(await operation.settled).toEqual({ status: "account-changed" });
});

test.each([
  ["switch-todo", "/s/test-token"],
  ["switch-board", "/board-invite/test-token"],
] as const)("%s uses its independent transition and expected destination", async (transition, destination) => {
  const fetch = vi.fn(async () => new Response(JSON.stringify({ destination }), { status: 200 }));
  vi.stubGlobal("fetch", fetch);
  submit(render(transition));
  await vi.waitFor(() => expect(window.location.assign).toHaveBeenCalledWith(destination));
  expect(fetch).toHaveBeenCalledWith(`/api/account/${transition}`, expect.objectContaining({ method: "POST" }));
});

test.each([
  ["switch-todo", "/s/test-token"],
  ["switch-board", "/board-invite/test-token"],
] as const)("%s protects pending work until switching is confirmed", async (transition, destination) => {
  let finish!: (value: SaveOutcome<void>) => void;
  const operation = mocks.owner!.start({
    scope: "note",
    label: "Note",
    snapshot: { title: "draft" },
    authenticationError: "Sign in",
    send: () => new Promise<SaveOutcome<void>>((resolve) => { finish = resolve; }),
  });
  await Promise.resolve();
  const fetch = vi.fn(async () => new Response(JSON.stringify({ destination }), { status: 200 }));
  vi.stubGlobal("fetch", fetch);
  submit(render(transition));
  expect(render(transition).some((node) => node.type === ConfirmNote)).toBe(true);
  click(render(transition), "stay");
  expect(fetch).not.toHaveBeenCalled();
  expect(mocks.owner!.getSnapshot()).toHaveLength(1);

  submit(render(transition));
  click(render(transition), "continue");
  await vi.waitFor(() => expect(window.location.assign).toHaveBeenCalledWith(destination));
  expect(mocks.owner!.getSnapshot()).toEqual([]);
  mocks.owner!.setAccount("bob");
  finish({ status: "failed", error: "Old account" });
  expect(await operation.settled).toEqual({ status: "account-changed" });
  expect(mocks.owner!.getSnapshot()).toEqual([]);
});

test("an uncertain transition reports the uncertainty and cannot be submitted again", async () => {
  const fetch = vi.fn(async () => { throw new Error("Connection lost"); });
  vi.stubGlobal("fetch", fetch);
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    submit(render());
    await vi.waitFor(() => expect(render().some((node) => node.props.children === "uncertain")).toBe(true));
    submit(render());
    expect(fetch).toHaveBeenCalledOnce();
    expect(window.location.assign).not.toHaveBeenCalled();
  } finally {
    log.mockRestore();
  }
});
