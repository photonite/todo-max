import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { useLocale, useTranslations } from "next-intl";
import { directionOf } from "@/i18n/locales";
import { safeReturnPath } from "@/lib/sharing/return-path";
import { Footer } from "@/app/_components/ui/footer";
import { GoogleButton } from "./google-button";
import { Intro } from "./intro";
import { Wordmark } from "@/app/_components/ui/wordmark";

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
  const dir = directionOf(useLocale());
  return (
    <main dir={dir} className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col items-center gap-10 px-4 pt-16 text-center">
      <Wordmark size="lg" tagline={t("tagline")} />
      <div className="flex w-full max-w-xs flex-col gap-3">
        <Suspense>
          <SignIn searchParams={searchParams} />
        </Suspense>
      </div>
      <Intro />
      <p className="max-w-md text-xs">
        {t("privacyNote")}
      </p>
      <Footer />
    </main>
  );
}
