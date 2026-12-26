import { useTranslations } from "next-intl";
import { DemoBoard } from "./demo-board";
import { ThemeSwitch } from "@/app/_components/account/theme-switch";
import { LanguageLinks } from "./language-links";

const notes = [
  { color: "yellow", tilt: "-rotate-2", n: 1 },
  { color: "pink", tilt: "rotate-2", n: 2 },
  { color: "blue", tilt: "-rotate-1", n: 3 },
] as const;

/** What the app is, for someone who has not signed in: a sample board, what it is for, and the languages. Shared by the sign-in page and the invitation pages. */
export function Intro() {
  const t = useTranslations("login");
  return (
    <>
      <DemoBoard />
      <ul className="grid w-full gap-8 text-start sm:grid-cols-3">
        {notes.map((n) => (
          <li key={n.n} className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2.5 font-hand text-2xl">
              <span aria-hidden data-color={n.color} className={`note ${n.tilt} size-4 shrink-0 !p-0 shadow-sm`} />
              {t(`note${n.n}Title`)}
            </h2>
            <p className="text-sm leading-6">{t(`note${n.n}Text`)}</p>
          </li>
        ))}
      </ul>
      <p className="text-sm">{t("extraFree")}</p>
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
        <LanguageLinks />
        <div className="w-40">
          <ThemeSwitch />
        </div>
      </div>
    </>
  );
}
