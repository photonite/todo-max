import { serveImport } from "@/lib/import/serve";

// A large file is many writes, one after another.
export const maxDuration = 300;

export async function POST(request: Request) {
  return serveImport(request);
}
