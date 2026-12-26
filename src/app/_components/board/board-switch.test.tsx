import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test } from "vitest";
import { getSwitchShown, getSwitchTarget, setSwitchShown, setSwitchTarget, type SwitchTarget } from "./board-switch";
import { BoardBody, BoardSurface } from "./board-switch-view";
import { NotesSkeleton } from "@/app/_components/card/skeleton";

const target: SwitchTarget = {
  id: "22222222-2222-4222-8222-222222222222",
  href: "/b/22222222-2222-4222-8222-222222222222",
  name: "Trip",
  color: "blue",
  surface: "wood",
  tint: "warm",
  shared: true,
  editable: false,
};

afterEach(() => {
  setSwitchTarget(null);
});

test("clearing the switch target also clears shown state", () => {
  setSwitchTarget(target);
  setSwitchShown(true);
  expect(getSwitchTarget()).toEqual(target);
  expect(getSwitchShown()).toBe(true);

  setSwitchTarget(null);
  expect(getSwitchTarget()).toBeNull();
  expect(getSwitchShown()).toBe(false);
});

test("BoardSurface renders the current board props on SSR without relying on DOM mutation", () => {
  setSwitchTarget(target);
  const html = renderToStaticMarkup(<BoardSurface surface="cork" tint="natural" shared={false} />);
  expect(html).toContain('data-testid="surface"');
  expect(html).toContain('data-surface="cork"');
  expect(html).toContain('data-tint="natural"');
  expect(html).not.toContain("data-shared=");
});

test("BoardBody renders children normally on initial SSR without placeholders", () => {
  setSwitchTarget(target);
  setSwitchShown(true);
  const html = renderToStaticMarkup(<BoardBody><p>Empty board</p></BoardBody>);
  expect(html).toContain("Empty board");
  expect(html).toContain('class="contents"');
  expect(html).not.toContain('class="hidden"');
});

test("NotesSkeleton uses immediate transition and matches target colors when given", () => {
  const html = renderToStaticMarkup(<NotesSkeleton immediate colors={["green", "blue"]} />);
  expect(html).toContain("notes-enter");
  expect(html).not.toContain("skeleton-late");
  expect(html).toContain('data-color="green"');
  expect(html).toContain('data-color="blue"');
  expect(html).not.toContain('data-color="pink"');
});
