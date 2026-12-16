import { Suspense } from "react";
import { safeReturnPath } from "@/lib/sharing/return-path";
import { GoogleButton } from "./google-button";

type Params = Promise<{ error?: string; next?: string }>;

async function SignIn({ searchParams }: { searchParams: Params }) {
  const { error, next } = await searchParams;
  const path = safeReturnPath(typeof next === "string" ? next : undefined);
  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          Sign-in was cancelled or didn&apos;t complete. Please try again.
        </p>
      )}
      <GoogleButton returnTo={path === "/" ? undefined : path} />
    </>
  );
}

export default function LoginPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xs flex-col justify-center gap-4 text-center">
      <h1 className="text-3xl font-semibold">todo-max</h1>
      <Suspense>
        <SignIn searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
