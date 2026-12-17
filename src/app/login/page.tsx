import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import { safeReturnPath } from "@/lib/sharing/return-path";
import { Footer } from "../_components/footer";
import { GoogleButton } from "./google-button";

const notes = [
  { color: "yellow", paper: "hstripes", tilt: "-rotate-2", n: 1 },
  { color: "pink", paper: "plain", tilt: "rotate-2", n: 2 },
  { color: "blue", paper: "grid", tilt: "-rotate-1", n: 3 },
] as const;

type Params = Promise<{ error?: string; next?: string }>;

async function SignIn({ searchParams }: { searchParams: Params }) {
  const t = await getTranslations("login");
  const { error, next } = await searchParams;
  const path = safeReturnPath(typeof next === "string" ? next : undefined);
  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {t("cancelled")}
        </p>
      )}
      <GoogleButton returnTo={path === "/" ? undefined : path} />
    </>
  );
}

export default function LoginPage({ searchParams }: { searchParams: Params }) {
  const t = useTranslations("login");
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center gap-10 px-4 pt-16 text-center">
      <div>
        <h1 className="font-hand text-5xl font-bold">todo-max</h1>
        <p className="mt-3 text-lg">{t("tagline")}</p>
      </div>
      <div className="flex w-full max-w-xs flex-col gap-3">
        <Suspense>
          <SignIn searchParams={searchParams} />
        </Suspense>
      </div>
      <ul className="grid w-full max-w-xs gap-6 sm:max-w-none sm:grid-cols-3">
        {notes.map((n) => (
          <li key={n.n} data-color={n.color} data-paper={n.paper} className={`note ${n.tilt} flex flex-col gap-2 p-5 text-start`}>
            <h2 className="font-hand text-2xl">{t(`note${n.n}Title`)}</h2>
            <p className="text-sm">{t(`note${n.n}Text`)}</p>
          </li>
        ))}
      </ul>
      <p className="max-w-md text-xs">
        {t("privacyNote")}
      </p>
      <Footer />
    </main>
  );
}
