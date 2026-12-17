import { Suspense } from "react";
import { safeReturnPath } from "@/lib/sharing/return-path";
import { Footer } from "../_components/footer";
import { GoogleButton } from "./google-button";

const notes = [
  { color: "yellow", paper: "hstripes", tilt: "-rotate-2", title: "Stick it up", text: "Write down what needs doing, on a note you pick the color of." },
  { color: "pink", paper: "plain", tilt: "rotate-2", title: "Do it together", text: "Invite people by email or with a link. You all see the same note, live." },
  { color: "blue", paper: "grid", tilt: "-rotate-1", title: "Know when it's done", text: "See who's on it, who started, and get told when someone finishes." },
];

type Params = Promise<{ error?: string; next?: string }>;

async function SignIn({ searchParams }: { searchParams: Params }) {
  const { error, next } = await searchParams;
  const path = safeReturnPath(typeof next === "string" ? next : undefined);
  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-danger">
          Sign-in was cancelled or didn&apos;t complete. Please try again.
        </p>
      )}
      <GoogleButton returnTo={path === "/" ? undefined : path} />
    </>
  );
}

export default function LoginPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center gap-10 px-4 pt-16 text-center">
      <div>
        <h1 className="font-hand text-5xl font-bold">todo-max</h1>
        <p className="mt-3 text-lg">A shared board of sticky notes for the things you need to do, alone or with people you know.</p>
      </div>
      <div className="flex w-full max-w-xs flex-col gap-3">
        <Suspense>
          <SignIn searchParams={searchParams} />
        </Suspense>
      </div>
      <ul className="grid w-full max-w-xs gap-6 sm:max-w-none sm:grid-cols-3">
        {notes.map((n) => (
          <li key={n.title} data-color={n.color} data-paper={n.paper} className={`note ${n.tilt} flex flex-col gap-2 p-5 text-left`}>
            <h2 className="font-hand text-2xl">{n.title}</h2>
            <p className="text-sm">{n.text}</p>
          </li>
        ))}
      </ul>
      <p className="max-w-md text-xs">
        You sign in with Google. If you want, todo-max can also search your Google contacts while you type an invite, and only when you ask it to.
      </p>
      <Footer />
    </main>
  );
}
