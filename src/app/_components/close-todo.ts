"use client";

import { createContext } from "react";

/** Closes the open todo, asking first if something in it hasn't been saved. */
export const CloseTodo = createContext<() => void>(() => {});

/** Sent to the open todo when it closes, so it puts its forms away. */
export const RESET_TODO = "todo:reset";
