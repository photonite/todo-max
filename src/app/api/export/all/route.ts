import { serveExport } from "@/lib/export/serve";

export async function GET(request: Request) {
  return serveExport(request, "all", "");
}
