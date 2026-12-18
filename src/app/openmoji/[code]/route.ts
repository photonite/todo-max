import { readFile } from "node:fs/promises";
import path from "node:path";
import codes from "@/lib/openmoji-codes.json";

const available = new Set(codes);

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const name = code.endsWith(".svg") ? code.slice(0, -4) : "";
  if (!available.has(name)) return new Response(null, { status: 404 });

  const svg = await readFile(path.join(process.cwd(), "node_modules/openmoji/color/svg", `${name}.svg`));
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
