import { serveExport } from "@/lib/export/serve";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return serveExport(request, "board", (await params).id);
}
