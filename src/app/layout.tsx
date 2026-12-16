import type { Metadata } from "next";
import { Kalam } from "next/font/google";
import { Tooltips } from "./_components/tooltips";
import "./globals.css";

const kalam = Kalam({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-kalam" });

export const metadata: Metadata = {
  title: "todo-max",
  description: "A collaborative todo list",
};

// Runs before first paint, so a chosen color mode never flashes.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={kalam.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">
        {children}
        <Tooltips />
      </body>
    </html>
  );
}
