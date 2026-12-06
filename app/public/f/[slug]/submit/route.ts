/**
 * POST /public/f/<slug>/submit — { answers, website } — a filled form. A route, not a server action: a self-hosted copy
 * behind APP_PASSWORD asks for the password on every server action (proxy.ts), and the public form must stay open.
 */
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { checkAnswers } from "@/lib/forms/questions";
import { addResponse, getFormBySlug } from "@/lib/forms/store";

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const body = (await request.json().catch(() => ({}))) as { answers?: unknown; website?: unknown };
  const form = await getFormBySlug(slug);
  if (!form) return NextResponse.json({ ok: false, errors: { form: "This form is no longer open." } }, { status: 404 });
  // A filled hidden field means a bot: it hears "done" and nothing is saved.
  if (typeof body.website === "string" && body.website) return NextResponse.json({ ok: true });
  const raw = body.answers && typeof body.answers === "object" ? (body.answers as Record<string, unknown>) : {};
  const { answers, errors } = checkAnswers(form.questions, raw);
  if (Object.keys(errors).length) return NextResponse.json({ ok: false, errors }, { status: 400 });
  await addResponse(form, answers);
  revalidatePath(`/forms/${form.id}/responses`);
  return NextResponse.json({ ok: true });
}
