import { isValidElement, type ReactElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  states: [] as unknown[],
  cursor: 0,
  action: Promise.resolve(),
  share: vi.fn(),
  invite: vi.fn(),
  trackedInvite: vi.fn(),
  trackedLink: vi.fn(),
  link: vi.fn(),
}));

vi.mock("react", async (importOriginal) => ({
  ...await importOriginal<typeof import("react")>(),
  useState: <T,>(initial?: T) => {
    const index = mocks.cursor++;
    if (index >= mocks.states.length) mocks.states.push(initial);
    return [mocks.states[index] as T, (value: T) => { mocks.states[index] = value; }];
  },
  useTransition: () => [false, (action: () => Promise<void>) => { mocks.action = action(); }],
}));
vi.mock("@/app/_components/saving/fetch-activity", () => ({
  useTrackedTransition: () => [false, (action: () => Promise<void>) => { mocks.action = action(); }],
  useTrackedRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("../../(app)/board-sharing-actions", () => ({
  inviteBoardMember: mocks.invite,
  replaceBoardLink: mocks.link,
  shareBoard: mocks.share,
}));
vi.mock("./use-board-invitation", () => ({
  useBoardInvitation: () => ({ send: mocks.trackedInvite, pending: false, uncertain: false, setError: vi.fn(), clearResult: vi.fn() }),
}));
vi.mock("./use-board-link", () => ({
  useBoardLink: () => ({ create: mocks.trackedLink, pending: false, uncertain: false, clear: vi.fn() }),
}));
vi.mock("./use-board-sharing-choice", () => ({
  useBoardSharingChoice: () => ({ save: vi.fn(), pending: false, uncertain: false }),
}));
vi.mock("./use-board-sharing-action", () => ({
  useBoardSharingAction: () => ({ run: vi.fn(), pending: () => false }),
}));

import { BoardSharingPanel, Tool } from "./board-sharing-panel";
import { Avatar } from "@/app/_components/ui/avatar";
import { EmailCombobox } from "./email-combobox";

type Props = {
  children?: ReactNode;
  "aria-label"?: string;
  label?: string;
  "data-1p-ignore"?: boolean;
  autoComplete?: string;
  name?: string;
  url?: string | null;
  onClick?: () => void;
  onChange?: (event: { target: { value: string } }) => void;
  onSubmit?: (event: { preventDefault: () => void }) => void;
};

function elements(node: ReactNode): ReactElement<Props>[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement<Props>(node)) return [];
  return [node, ...elements(node.props.children)];
}

function render(shared = false) {
  mocks.cursor = 0;
  return elements(BoardSharingPanel({
    boardId: "board", active: () => true, onDirtyChange: vi.fn(), shared, owner: true, canManage: true, userId: "owner",
    info: {
      members: shared ? [
        { id: "owner", name: "Owner", avatar: "https://example.test/owner", role: "owner" },
        { id: "member", name: "Member", avatar: "https://example.test/member", role: "member" },
      ] : [],
      invites: [], linkOn: false,
    },
  }));
}

function button(nodes: ReactElement<Props>[], label: string) {
  const found = nodes.find((node) => (node.type === "button" && (Array.isArray(node.props.children) ? node.props.children.includes(label) : node.props.children === label)) || (node.type === Tool && node.props.label === label));
  if (!found?.props.onClick) throw new Error(`Missing button: ${label}`);
  return found.props.onClick;
}

beforeEach(() => {
  mocks.states = [];
  mocks.cursor = 0;
  mocks.share.mockReset().mockResolvedValue(undefined);
  mocks.invite.mockReset().mockResolvedValue({ status: "created", path: "/invite", outcome: "sent" });
  mocks.trackedInvite.mockReset();
  mocks.trackedLink.mockReset();
  mocks.link.mockReset().mockResolvedValue("/board-invite/token");
  vi.stubGlobal("window", { location: { origin: "http://localhost:3100" } });
});
afterEach(() => vi.unstubAllGlobals());

describe("private board sharing", () => {
  test("offers options immediately and does not share if confirmation is canceled", async () => {
    let nodes = render();
    const input = nodes.find((node) => node.type === EmailCombobox);
    expect(input?.props.label).toBe("inviteEmail");
    expect(nodes.some((node) => node.props.children === "shareWarning")).toBe(true);
    button(nodes, "createLink")();
    nodes = render();
    button(nodes, "cancel")();
    expect(mocks.share).not.toHaveBeenCalled();
    expect(mocks.link).not.toHaveBeenCalled();

    nodes = render();
    button(nodes, "createLink")();
    button(render(), "confirm")();
    expect(mocks.trackedLink).toHaveBeenCalledWith(true);
    expect(mocks.invite).not.toHaveBeenCalled();
  });

  test("confirms before sharing and sending the selected email invitation", async () => {
    let nodes = render();
    const input = nodes.find((node) => node.type === EmailCombobox);
    (input?.props.onChange as unknown as (value: string) => void)("member@example.test");
    nodes = render();
    nodes.find((node) => node.type === "form")?.props.onSubmit?.({ preventDefault: vi.fn() });
    expect(mocks.share).not.toHaveBeenCalled();
    expect(mocks.invite).not.toHaveBeenCalled();
    button(render(), "confirm")();
    expect(mocks.trackedInvite).toHaveBeenCalledWith("member@example.test", true);
    expect(mocks.link).not.toHaveBeenCalled();
  });

  test("shows the owner and member profile images in the sharing form", () => {
    const avatars = render(true).filter((node) => node.type === Avatar);
    expect(avatars.map((avatar) => [avatar.props.name, avatar.props.url])).toEqual([
      ["Owner", "https://example.test/owner"],
      ["Member", "https://example.test/member"],
    ]);
  });
});
