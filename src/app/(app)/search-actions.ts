"use server";

import { requireUser } from "@/lib/auth";
import { loadSearchData } from "./search-data";

/** Every card the person can see, for the search page; read ahead from a board so the page opens without a loading state. */
export async function loadAllBoards() {
  const { supabase, user } = await requireUser();
  const { cards, boards, owners, assignees } = await loadSearchData(supabase, user.id);
  return { cards, boards, owners, assignees };
}
