import { isBoardId } from "@/lib/todos/boards";
import { isKind, type Kind } from "@/lib/todos/kinds";
import {
  isColor,
  isFrame,
  isPaper,
  isSize,
  type Color,
  type Frame,
  type Paper,
  type Size,
} from "@/lib/todos/notes";
import type { RecoverySnapshot } from "./operation-owner";

export type NewNoteDraft = {
  title: string;
  description: string;
  dueDate: string;
  color: Color;
  paper: Paper;
  frame: Frame | null;
  size: Size | null;
  kind: Kind;
  board: string | null;
  shared: boolean;
};

export type EditNoteDraft = {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  color: Color;
  paper: Paper;
  kind: Kind;
  baseVersion: number;
  baseDescription: string;
};

export function editNoteDraft(snapshot: RecoverySnapshot | undefined): EditNoteDraft | null {
  if (!snapshot || snapshot._recovery !== "note-edit" || !isBoardId(snapshot.id)
    || typeof snapshot.title !== "string" || typeof snapshot.description !== "string"
    || typeof snapshot.dueDate !== "string" || typeof snapshot.color !== "string" || !isColor(snapshot.color)
    || typeof snapshot.paper !== "string" || !isPaper(snapshot.paper) || !isKind(snapshot.kind)
    || typeof snapshot.baseDescription !== "string" || typeof snapshot.baseVersion !== "string"
    || !/^\d+$/.test(snapshot.baseVersion) || !Number.isSafeInteger(Number(snapshot.baseVersion))) return null;
  return {
    id: snapshot.id, title: snapshot.title, description: snapshot.description, dueDate: snapshot.dueDate,
    color: snapshot.color, paper: snapshot.paper, kind: snapshot.kind,
    baseVersion: Number(snapshot.baseVersion), baseDescription: snapshot.baseDescription,
  };
}

export function newNoteDraft(
  snapshot: RecoverySnapshot | undefined,
): NewNoteDraft | null {
  if (
    !snapshot ||
    snapshot._recovery !== "note-create" ||
    typeof snapshot.title !== "string" ||
    typeof snapshot.description !== "string" ||
    typeof snapshot.dueDate !== "string" ||
    typeof snapshot.color !== "string" ||
    !isColor(snapshot.color) ||
    typeof snapshot.paper !== "string" ||
    !isPaper(snapshot.paper) ||
    typeof snapshot.frame !== "string" ||
    (snapshot.frame !== "" && !isFrame(snapshot.frame)) ||
    typeof snapshot.size !== "string" ||
    (snapshot.size !== "" && !isSize(snapshot.size)) ||
    !isKind(snapshot.kind) ||
    typeof snapshot.board !== "string" ||
    (snapshot.board !== "" && !isBoardId(snapshot.board)) ||
    (snapshot.sharedBoard !== "true" && snapshot.sharedBoard !== "false") ||
    (snapshot.sharedBoard === "true" && !isBoardId(snapshot.board))
  )
    return null;
  return {
    title: snapshot.title,
    description: snapshot.description,
    dueDate: snapshot.dueDate,
    color: snapshot.color,
    paper: snapshot.paper,
    frame: snapshot.frame || null,
    size: snapshot.size || null,
    kind: snapshot.kind,
    board: snapshot.board || null,
    shared: snapshot.sharedBoard === "true",
  };
}
