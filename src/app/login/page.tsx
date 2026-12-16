import { Suspense } from "react";
import { GoogleButton } from "./google-button";

async function SignInError({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!(await searchParams).error) return null;
  return (
    <p role="alert" className="text-sm text-red-600">
      Sign-in was cancelled or didn&apos;t complete. Please try again.
    </p>
  );
}

export default function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xs flex-col justify-center gap-4 text-center">
      <h1 className="text-3xl font-semibold">todo-max</h1>
      <Suspense>
        <SignInError searchParams={searchParams} />
      </Suspense>
      <GoogleButton />
    </main>
  );
}
