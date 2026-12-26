import { Suspense } from "react";
import { AppFrame } from "../_components/app-frame";
import { BoardSkeleton } from "@/app/_components/card/skeleton";
import { JoinedToast } from "@/app/_components/sharing/joined-toast";
import { Flags } from "./flags";

export default function AppLayout({ children, list }: { children: React.ReactNode; list: React.ReactNode }) {
  // The frame reads the URL to know whether a todo is open, which is only known at request time.
  return (
    <Suspense>
      <AppFrame
        list={
          <Suspense fallback={<BoardSkeleton />}>
            {list}
          </Suspense>
        }
      >
        {children}
      </AppFrame>
      <JoinedToast />
      <Suspense>
        <Flags />
      </Suspense>
    </Suspense>
  );
}
