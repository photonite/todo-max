import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { directionOf } from "@/i18n/locales";
import { Footer } from "@/app/_components/ui/footer";
import { APP_NAME } from "@/lib/brand";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("privacy");
  return { title: t("metaTitle") };
}

const CONTACT = "todomax.app@gmail.com";

const SECTIONS = [6, 9, 3, 5, 1, 3];

export default async function PrivacyPage() {
  const t = await getTranslations("privacy");
  const dir = directionOf(await getLocale());
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-6 px-4 pt-10 pb-2">
      <Link
        href="/"
        className="flex min-h-11 items-center self-start font-hand text-3xl font-bold"
      >
        {APP_NAME}
      </Link>
      <article dir={dir} className="flex flex-col gap-6 rounded-2xl bg-surface p-6 text-sm leading-6 sm:p-8">
        <h1 className="font-hand text-3xl">{t("title")}</h1>
        {SECTIONS.map((count, i) => (
          <section key={i}>
            <h2 className="mb-2 text-base font-semibold">{t(`s${i + 1}`)}</h2>
            <ul className="flex list-disc flex-col gap-1.5 ps-5">
              {Array.from({ length: count }, (_, j) => (
                <li key={j}>{t(`s${i + 1}i${j + 1}`)}</li>
              ))}
            </ul>
          </section>
        ))}
        <section>
          <h2 className="mb-2 text-base font-semibold">{t("contactTitle")}</h2>
          <p>{t("contact", { email: CONTACT })}</p>
        </section>
      </article>
      <Footer />
    </main>
  );
}
