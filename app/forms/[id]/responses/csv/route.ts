import { responsesCsv } from "@/lib/forms/questions";
import { getForm, listResponses } from "@/lib/forms/store";
import { requireViewer } from "@/lib/viewer";

/** The responses as a CSV file, oldest first — opens in any spreadsheet. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireViewer();
  const { id } = await params;
  const form = await getForm(id);
  if (!form) return new Response("Not found", { status: 404 });
  const csv = responsesCsv(form.questions, (await listResponses(id)).reverse());
  const name = (form.title || "form").replace(/[^A-Za-z0-9 _-]/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || "form";
  return new Response("﻿" + csv, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${name}-responses.csv"`, "cache-control": "no-store" },
  });
}
