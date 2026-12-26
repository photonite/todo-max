import type { Metadata } from "next";
import { Suspense } from "react";
import { FetchActivityProvider } from "@/app/_components/saving/fetch-activity";
import { Kalam, Lemonada } from "next/font/google";
import { IntlProvider } from "@/app/_components/account/intl-provider";
import { OperationProvider } from "@/app/_components/saving/operation-provider";
import { OperationStatus } from "@/app/_components/saving/operation-status";
import { PendingNotesProvider } from "@/app/_components/card/pending-notes";
import { Tooltips } from "@/app/_components/ui/tooltips";
import "./globals.css";
import { APP_NAME } from "@/lib/brand";

const kalam = Kalam({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-kalam" });
// Kalam has no Arabic letters. This one is played with for the same handwritten feel, loaded only when a page uses Arabic.
const arabicHand = Lemonada({ subsets: ["arabic"], variable: "--font-arabic-hand" });

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Personal boards of sticky notes and todos, shared with the people you choose",
};

// Runs before first paint, so a chosen color mode never flashes.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
// The page is written before the language is known, so this sets its language before first paint, from the cookie that remembers the choice.
const languageScript = `try{var m=document.cookie.match(/(?:^|; )locale=(en|es|ar)/);var l=m?m[1]:(navigator.language||"en").slice(0,2);if(l!=="es"&&l!=="ar")l="en";var h=document.documentElement;h.lang=l}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${kalam.variable} ${arabicHand.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: languageScript }} />
      </head>
      <body className="antialiased">
        <Suspense>
          <IntlProvider>
            <OperationProvider>
              <FetchActivityProvider>
                <PendingNotesProvider>
                  {children}
                  <OperationStatus />
                </PendingNotesProvider>
                <Tooltips />
              </FetchActivityProvider>
            </OperationProvider>
          </IntlProvider>
        </Suspense>
      </body>
    </html>
  );
}
