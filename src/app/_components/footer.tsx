import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto flex items-center justify-center gap-3 pt-8 text-xs">
      <span>todo-max</span>
      <span aria-hidden>·</span>
      <Link href="/privacy" className="flex min-h-11 items-center underline">Privacy</Link>
    </footer>
  );
}
