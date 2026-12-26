"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { BoardPeople } from "@/app/_components/board/board-name";
import { TodoNote } from "@/app/_components/card/todo-row";
import type { Todo } from "@/lib/todos/view";
import { SURFACES, TINTS, type Surface, type Tint } from "@/lib/todos/boards";

const lena = { id: "demo-lena", name: "Lena", avatar: "/avatars/lena.svg" };
const sam = { id: "demo-sam", name: "Sam", avatar: "/avatars/sam.svg" };
const ana = { id: "demo-ana", name: "Ana", avatar: "/avatars/ana.svg" };

const people = [
  { ...lena, owner: true },
  { ...sam, owner: false, admin: true },
  { ...ana, owner: false },
];

/** A sample card, with everything a real one carries. */
function sample(todo: Partial<Todo> & Pick<Todo, "id" | "title" | "color" | "paper">): Todo {
  return {
    kind: "todo",
    description: null,
    descriptionVersion: 1,
    due_date: null,
    status: "open",
    created_at: "2026-01-01T00:00:00Z",
    pinned: false,
    frame: null,
    size: null,
    role: "recipient",
    owner: lena,
    members: [],
    invites: [],
    linkOn: false,
    parentId: null,
    people: [lena, sam, ana],
    boardPeople: [],
    manages: false,
    assignees: [],
    attachments: [],
    invitees: [],
    subtasks: { done: 0, total: 0 },
    ...todo,
  };
}

/** A board as it looks once someone is signed in. The cards are the app's own, drawn from sample text and made inert: a picture of the app, not its data. Its surface and color can be tried. */
export function DemoBoard() {
  const t = useTranslations("login");
  const boards = useTranslations("boards");
  const [surface, setSurface] = useState<Surface>("cork");
  const [tint, setTint] = useState<Tint>("natural");
  const notes = [
    sample({ id: "demo-a", title: t("demoATitle"), description: t("demoAText"), color: "yellow", paper: "hstripes", status: "done", frame: "washi" }),
    sample({ id: "demo-b", title: t("demoBTitle"), description: t("demoBText"), color: "pink", paper: "plain", assignees: [sam], subtasks: { done: 1, total: 3 }, frame: "stars" }),
    sample({ id: "demo-c", title: t("demoCTitle"), description: t("demoCText"), color: "blue", paper: "checks", kind: "note", status: null, pinned: true }),
  ];
  return (
    <div className="flex w-full flex-col gap-4">
      <div inert aria-hidden dir="ltr" data-surface={surface} data-tint={tint} className="landing-board relative w-full overflow-hidden rounded-3xl p-5 text-start shadow-lg ring-1 ring-black/10 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
          <span dir="auto" className="font-hand text-3xl font-bold">{t("demoBoard")}</span>
          <BoardPeople boardId="demo" people={people} inert />
        </div>
        <ul className="grid grid-cols-1 items-start gap-x-6 gap-y-8 pt-8 sm:grid-cols-3 sm:gap-x-10">
          {notes.map((todo) => (
            <TodoNote key={todo.id} todo={todo} subtasks={[]} comments={todo.id === "demo-b" ? 2 : 0} userId="demo-viewer" sharedBoard="demo" />
          ))}
        </ul>
      </div>
      {/* A visitor can try the surfaces and colors before signing in: one small row, named by tooltips. */}
      <div role="group" aria-label={boards("surface")} className="flex flex-wrap items-center justify-center">
        {SURFACES.map((sf) => (
          <button key={sf} type="button" aria-label={boards(`surfaces.${sf}`)} aria-pressed={sf === surface} data-tooltip={boards(`surfaces.${sf}`)} data-testid={`surface-${sf}`} onClick={() => setSurface(sf)} className="flex size-8 items-center justify-center rounded-md motion-safe:transition hover:scale-110">
            <span aria-hidden data-surface={sf} data-tint="natural" className={`surface-swatch block size-5 rounded-md border border-black/30 ${sf === surface ? "ring-2 ring-[#262420]" : ""}`} />
          </button>
        ))}
        <span aria-hidden className="mx-2 h-4 w-px bg-foreground/25" />
        {TINTS.map((ti) => (
          <button key={ti} type="button" aria-label={boards(`tints.${ti}`)} aria-pressed={ti === tint} data-tooltip={boards(`tints.${ti}`)} data-testid={`tint-${ti}`} onClick={() => setTint(ti)} className="flex size-8 items-center justify-center rounded-full motion-safe:transition hover:scale-110">
            <span aria-hidden data-surface={surface} data-tint={ti} className={`surface-swatch block size-4 rounded-full border border-black/30 ${ti === tint ? "ring-2 ring-[#262420]" : ""}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
