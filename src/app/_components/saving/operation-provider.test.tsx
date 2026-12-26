import { beforeEach, expect, test, vi } from "vitest";

type Session = { user: { id: string }; access_token: string; expires_at: number };
const mocks = vi.hoisted(() => ({
  effect: undefined as (() => void | (() => void)) | undefined,
  onChange: undefined as ((event: string, session: Session | null) => void) | undefined,
  unsubscribe: vi.fn(),
}));

vi.mock("react", async (importOriginal) => ({
  ...await importOriginal<typeof import("react")>(),
  useRef: <T,>(value: T) => ({ current: value }),
  useState: <T,>(create: () => T) => [create(), vi.fn()],
  useEffect: (effect: () => void | (() => void)) => { mocks.effect = effect; },
}));
vi.mock("../../../lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      onAuthStateChange: (listener: (event: string, session: Session | null) => void) => {
        mocks.onChange = listener;
        return { data: { subscription: { unsubscribe: mocks.unsubscribe } } };
      },
    },
  }),
}));

import { OperationProvider } from "./operation-provider";

beforeEach(() => {
  mocks.effect = undefined;
  mocks.onChange = undefined;
  mocks.unsubscribe.mockReset();
});

test("keeps the owner across token refreshes and clears it when the session changes", async () => {
  const element = OperationProvider({ children: null });
  const owner = element.props.value;
  const cleanup = mocks.effect?.();
  const alice = { user: { id: "alice" }, access_token: "first", expires_at: Math.floor(Date.now() / 1000) + 60 };
  mocks.onChange?.("INITIAL_SESSION", alice);

  const send = vi.fn<(token: string, current: () => boolean) => Promise<{ status: "failed"; error: string }>>(
    async () => ({ status: "failed", error: "Not saved" }),
  );
  const operation = owner.start({ scope: "note", label: "Note", snapshot: { title: "draft" }, authenticationError: "Sign in", send });
  await operation.settled;
  expect(send).toHaveBeenCalledWith("first", expect.any(Function));
  const isCurrent = send.mock.calls[0][1];
  expect(isCurrent()).toBe(true);
  mocks.onChange?.("TOKEN_REFRESHED", { ...alice, access_token: "second" });
  expect(owner.getSnapshot()).toHaveLength(1);
  const second = owner.start({ scope: "board", label: "Board", authenticationError: "Sign in", send });
  await second.settled;
  expect(send).toHaveBeenLastCalledWith("second", expect.any(Function));

  mocks.onChange?.("SIGNED_OUT", null);
  expect(isCurrent()).toBe(false);
  expect(owner.getSnapshot()).toEqual([]);
  const signedOut = owner.start({ scope: "note", label: "Note", authenticationError: "Sign in", send });
  expect(await signedOut.settled).toEqual({ status: "failed", error: "Sign in" });
  expect(send).toHaveBeenCalledTimes(2);
  cleanup?.();
  expect(mocks.unsubscribe).toHaveBeenCalledOnce();
});
