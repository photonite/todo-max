"use client";

import { useTranslations } from "next-intl";
import { inlineField } from "@/app/_components/ui/form-field-styles";

/** What happens to a person's own cards on a shared board they are leaving or deleting. */
export type CardChoice = "keep" | "unsorted" | "focus" | "board" | "delete";
/** `board` is a board id, or NEW_BOARD to make one named `name` first. */
export type ChoiceValue = { choice: CardChoice; board: string; name: string };
export const NEW_BOARD = "new";

/** The choices and the board to take the cards to, asked before leaving or deleting. Delete warns about what goes with the cards. */
export function CardChoicePicker({ value, onChange, count, boards, options, canCreate = false }: {
  value: ChoiceValue; onChange: (value: ChoiceValue) => void; count: number; boards: { id: string; name: string }[]; options: CardChoice[]; canCreate?: boolean;
}) {
  const t = useTranslations("cardChoice");
  return (
    <fieldset data-testid="card-choice" className="flex flex-col gap-1 font-hand text-base">
      <legend className="mb-1 p-0 text-base">{t("ask", { count })}</legend>
      {options.filter((o) => o !== "board" || boards.length > 0 || canCreate).map((option) => (
        <label key={option} className="group grid min-h-9 cursor-pointer grid-cols-[1.25rem_1fr] items-center gap-x-2 gap-y-1 rounded-xl py-1 hover:bg-foreground/[0.07] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-current/60">
          <input type="radio" name="card-choice" data-testid={`card-choice-${option}`} checked={value.choice === option} onChange={() => onChange({ ...value, choice: option })} className="peer sr-only" />
          {/* A circle drawn in pencil, filled with a scribble when chosen. */}
          <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-[50%_45%_55%_48%/48%_55%_45%_50%] border-[1.5px] border-current/60 peer-checked:border-current after:size-2.5 after:scale-0 after:rounded-[50%_45%_55%_48%/48%_55%_45%_50%] after:bg-current after:transition-transform peer-checked:after:scale-100" />
          <span>{t(option)}</span>
          {option === "board" && value.choice === "board" && (
            <select aria-label={t("pickBoard")} data-testid="card-choice-pick" value={value.board} onChange={(e) => onChange({ ...value, board: e.target.value })} className={`${inlineField} col-start-2 min-h-9 font-hand`}>
              {boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              {canCreate && <option value={NEW_BOARD}>{t("newBoard")}</option>}
            </select>
          )}
          {option === "board" && value.choice === "board" && value.board === NEW_BOARD && (
            <input type="text" data-testid="card-choice-name" aria-label={t("newBoardName")} placeholder={t("newBoardName")} value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} className={`${inlineField} col-start-2 min-h-9 font-hand`} />
          )}
        </label>
      ))}
      {value.choice === "delete" && <p role="alert" data-testid="card-choice-warning" className="text-danger">{t("deleteWarning")}</p>}
    </fieldset>
  );
}

/** The first choice for a person's cards, and the first board to take them to. */
export const startingChoice = (choice: CardChoice, boards: { id: string }[], canCreate = false): ChoiceValue => ({ choice, board: boards[0]?.id ?? (canCreate ? NEW_BOARD : ""), name: "" });

/** Whether the choice is ready to send: a board to take the cards to, or a name for the new one. */
export const choiceReady = (value: ChoiceValue) => value.choice !== "board" || (value.board === NEW_BOARD ? value.name.trim().length > 0 : value.board !== "");
