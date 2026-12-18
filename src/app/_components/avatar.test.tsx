import { beforeEach, expect, test, vi } from "vitest";

const state = vi.hoisted(() => ({ failed: null as string | null }));
vi.mock("react", async (original) => ({
  ...await original<typeof import("react")>(),
  useState: () => [state.failed, (value: string | null) => { state.failed = value; }],
}));

import { Avatar } from "./avatar";

beforeEach(() => { state.failed = null; });

test("replaces an inaccessible photo with initials", () => {
  const url = "https://lh3.googleusercontent.com/photo";
  const photo = Avatar({ name: "Mia Jones", url });
  expect(photo.type).toBe("img");
  photo.props.onError();
  const fallback = Avatar({ name: "Mia Jones", url });
  expect(fallback.props["data-testid"]).toBe("avatar-initials");
  expect(fallback.props.children).toBe("MJ");
});
