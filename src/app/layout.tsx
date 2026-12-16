import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "todo-max",
  description: "A collaborative todo list",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
