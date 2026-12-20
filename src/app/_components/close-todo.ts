"use client";

import { createContext } from "react";

/** Closes the open todo, asking first if something in it hasn't been saved. */
export const CloseTodo = createContext<() => void>(() => {});

/** Lets the open todo say where closing it leads: the board, or the todo it is a part of. */
export const CloseTo = createContext<(href: string) => void>(() => {});

/** Lets the open todo say which board it is on, so closing it goes back there. */
export const HomeTo = createContext<(href: string) => void>(() => {});

/** Sent to the open todo when it closes, so it puts its forms away. */
export const RESET_TODO = "todo:reset";
/** The note is about to go: whatever was discarded can be cleared. */
export const SETTLE_TODO = "todo:settle";

/** Sent when a person presses another board, so the board area can show a placeholder while the new one is fetched. */
export const SWITCH_BOARD = "board:switch";
