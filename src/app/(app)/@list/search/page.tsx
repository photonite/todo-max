import { Suspense } from "react";
import { SearchSkeleton } from "../../../_components/skeleton";
import { SearchView } from "../../search-view";

// Every card the person can see, found by words. The address holds the words and where to look, so a search can be bookmarked.
export default function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; scope?: string | string[]; from?: string | string[] }> }) {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <SearchView params={searchParams} />
    </Suspense>
  );
}
