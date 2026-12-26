import * as PaperArt from "@/app/_components/art/paper";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { APP_NAME } from "../../../lib/brand";

const GITHUB = "https://github.com/photonite";

const LINKEDIN = "https://www.linkedin.com/in/alaa-saleh/";

const icon =
  "flex h-11 w-7 items-center justify-center motion-safe:transition hover:-rotate-6 hover:scale-110";

export async function Footer() {
  const t = await getTranslations("footer");
  return (
    <footer className="site-footer mt-auto ms-[calc(50%-50vw)] w-screen self-start text-xs">
      <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-foreground/15 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span>{APP_NAME}</span>
          <span aria-hidden>·</span>
          <Link
            href="/privacy"
            className="flex min-h-11 items-center underline"
          >
            {t("privacy")}
          </Link>
        </div>
        <div className="ms-auto flex items-center">
          <span className="me-1">
            {t.rich("builtBy", { strong: (chunks) => <strong className="font-semibold">{chunks}</strong> })}
          </span>
          <a
            href={GITHUB}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            data-tooltip="GitHub"
            className={icon}
          >
            <PaperArt.GitHub className="size-[18px]" />
          </a>
          <a
            href={LINKEDIN}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            data-tooltip="LinkedIn"
            className={icon}
          >
            <PaperArt.LinkedIn className="size-[18px]" />
          </a>
        </div>
      </div>
    </footer>
  );
}
