import { expect, test } from "vitest";
import { expectedSkips, selectionReducer, undoSteps, type SelectedCard } from "./selection";

const card = (id: string, owned = true, subtask = false): SelectedCard => ({ id, title: id, owned, subtask });
const shared = { place: "b1", shared: true, manages: false };

test("on a shared board a member cannot take off or move cards that are not theirs", () => {
  const cards = [card("mine"), card("theirs", false)];
  expect([...expectedSkips(cards, "takeOff", shared)]).toEqual([["theirs", "notYours"]]);
  expect([...expectedSkips(cards, "move", shared)]).toEqual([["theirs", "notYours"]]);
  expect(expectedSkips(cards, "add", shared).size).toBe(0);
  expect(expectedSkips(cards, "takeOff", { ...shared, manages: true }).size).toBe(0);
  expect(expectedSkips(cards, "takeOff", { place: "focus", shared: false, manages: true }).size).toBe(0);
});

test("a subtask is always skipped, and delete skips nothing", () => {
  const cards = [card("sub", true, true), card("theirs", false)];
  expect([...expectedSkips(cards, "add", shared)]).toEqual([["sub", "subtask"]]);
  expect(expectedSkips(cards, "delete", shared).size).toBe(0);
});

test("undo puts each card back exactly as far as it went", () => {
  const steps = undoSteps([
    { id: "moved", outcome: "done", tookOff: true, putOn: true },
    { id: "wasThere", outcome: "done", tookOff: true, putOn: false },
    { id: "added", outcome: "done", tookOff: false, putOn: true },
    { id: "same", outcome: "already", tookOff: false, putOn: false },
    { id: "no", outcome: "skipped", tookOff: false, putOn: false },
  ], "work", "home");
  expect(steps).toEqual([
    { ids: ["moved"], from: "home", to: "work" },
    { ids: ["added"], from: "home", to: null },
    { ids: ["wasThere"], from: null, to: "work" },
  ]);
  expect(undoSteps([{ id: "same", outcome: "already", tookOff: false, putOn: false }], null, "home")).toEqual([]);
});

test("select mode starts empty or with the note clicked, toggles notes, and ends on another board", () => {
  let s = selectionReducer({ board: "b1", selecting: false, selected: [] }, { type: "start" });
  expect(s).toEqual({ board: "b1", selecting: true, selected: [] });
  s = selectionReducer(s, { type: "toggle", id: "a" });
  s = selectionReducer(s, { type: "toggle", id: "b" });
  s = selectionReducer(s, { type: "toggle", id: "a" });
  expect(s.selected).toEqual(["b"]);
  expect(selectionReducer(s, { type: "board", board: "b1" })).toBe(s);
  expect(selectionReducer(s, { type: "board", board: "b2" })).toEqual({ board: "b2", selecting: false, selected: [] });
  expect(selectionReducer(s, { type: "stop" }).selected).toEqual([]);
  expect(selectionReducer(s, { type: "start", id: "c" }).selected).toEqual(["c"]);
  expect(selectionReducer(s, { type: "set", ids: ["x", "y"] }).selected).toEqual(["x", "y"]);
});

test("unselecting the last card ends select mode", () => {
  let s = selectionReducer({ board: "b1", selecting: false, selected: [] }, { type: "start", id: "a" });
  s = selectionReducer(s, { type: "toggle", id: "b" });
  s = selectionReducer(s, { type: "toggle", id: "a" });
  expect(s).toEqual({ board: "b1", selecting: true, selected: ["b"] });
  expect(selectionReducer(s, { type: "toggle", id: "b" })).toEqual({ board: "b1", selecting: false, selected: [] });
});
