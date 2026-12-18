"use server";

import { requireUser } from "@/lib/auth";
import { loadSearchData } from "./search-data";

/** Everything the quick search looks through, read when it is opened. */
export async function loadSearchCorpus() {
  const { supabase, user } = await requireUser();
  const { cards, boards } = await loadSearchData(supabase, user.id);
  return { cards, boards };
}
