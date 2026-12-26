import { isValidElement, type ReactElement, type ReactNode } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const state = vi.hoisted(() => ({ value: false }));
vi.mock("react", async (original) => ({
  ...await original<typeof import("react")>(),
  useState: () => [state.value, (value: boolean) => { state.value = value; }],
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

import { InvitationActions } from "./notifications-bell";

type Props = { children?: ReactNode; onClick?: () => void; disabled?: boolean; "aria-label"?: string };
function buttons(node: ReactNode): ReactElement<Props>[] {
  if (Array.isArray(node)) return node.flatMap(buttons);
  if (!isValidElement<Props>(node)) return [];
  return [...(node.type === "button" ? [node] : []), ...buttons(node.props.children)];
}

function render(kind: "board" | "todo", respond: (accept: boolean) => void, pending = false) {
  return buttons(InvitationActions({ kind, pending, onRespond: respond }));
}

function click(nodes: ReactElement<Props>[], label: string) {
  const action = nodes.find((node) => node.props.children === label || node.props["aria-label"] === label)?.props.onClick;
  if (!action) throw new Error(`Missing action: ${label}`);
  action();
}

beforeEach(() => { state.value = false; });

describe("invitation notification actions", () => {
  test("requires confirmation for a todo decline and allows cancellation", () => {
    const respond = vi.fn();
    click(render("todo", respond), "decline");
    expect(respond).not.toHaveBeenCalled();
    click(render("todo", respond), "cancel");
    expect(respond).not.toHaveBeenCalled();
    click(render("todo", respond), "acceptTodo");
    expect(respond).toHaveBeenCalledWith(true);
    click(render("todo", respond), "decline");
    click(render("todo", respond), "confirmDecline");
    expect(respond).toHaveBeenLastCalledWith(false);
  });

  test("keeps board declines direct and disables pending confirmation", () => {
    const respond = vi.fn();
    click(render("board", respond), "decline");
    expect(respond).toHaveBeenCalledWith(false);
    click(render("todo", respond), "decline");
    expect(render("todo", respond, true).every((node) => node.props.disabled)).toBe(true);
  });
});
