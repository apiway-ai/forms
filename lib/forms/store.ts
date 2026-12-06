/**
 * Forms and responses in the app's own database. On Apiway every response also becomes a lead
 * (`apiway.leads.create`), so the owner gets it in Telegram or a Google Sheet. The response is saved first: a failed
 * Apiway call never loses it.
 */
import { apiway } from "@/apiway-kit/sdk";
import { one, query } from "@/lib/db";

import { answerFields, cleanQuestions, shortId, type Answers, type Question } from "./questions";

export type Form = { id: string; slug: string; title: string; description: string; questions: Question[]; thanks: string; createdAt: string; responses: number };
export type FormResponse = { id: string; answers: Answers; createdAt: string };

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v ?? ""));
const json = (v: unknown) => (typeof v === "string" ? JSON.parse(v) : v);
const toForm = (r: Record<string, unknown>): Form => ({
  id: String(r.id),
  slug: String(r.slug),
  title: String(r.title ?? ""),
  description: String(r.description ?? ""),
  questions: cleanQuestions(json(r.questions)),
  thanks: String(r.thanks ?? ""),
  createdAt: iso(r.created_at),
  responses: Number(r.responses ?? 0),
});

const COUNT = `(select count(*) from responses r where r.form_id = f.id)::int as responses`;

export async function listForms(): Promise<Form[]> {
  return (await query(`select f.*, ${COUNT} from forms f order by f.created_at desc limit 500`)).map(toForm);
}

export async function getForm(id: string): Promise<Form | null> {
  const r = await one(`select f.*, ${COUNT} from forms f where f.id = $1`, [id]);
  return r ? toForm(r) : null;
}

export async function getFormBySlug(slug: string): Promise<Form | null> {
  const r = await one(`select f.*, 0 as responses from forms f where f.slug = $1`, [slug]);
  return r ? toForm(r) : null;
}

/** A new empty form with one question to start from. The public address is a short random word that never changes. */
export async function createForm(): Promise<string> {
  const id = shortId() + shortId();
  const questions: Question[] = [{ id: shortId(), type: "short", title: "What is your name?", required: true }];
  await query(`insert into forms (id, slug, title, questions) values ($1, $2, $3, $4::jsonb)`, [id, shortId(), "Untitled form", JSON.stringify(questions)]);
  return id;
}

export async function saveForm(id: string, input: { title: string; description: string; thanks: string; questions: unknown }): Promise<void> {
  await query(`update forms set title = $2, description = $3, thanks = $4, questions = $5::jsonb where id = $1`, [
    id,
    input.title.trim().slice(0, 200),
    input.description.trim().slice(0, 2000),
    input.thanks.trim().slice(0, 1000),
    JSON.stringify(cleanQuestions(input.questions)),
  ]);
}

/** Removes the form and its responses. */
export async function deleteForm(id: string): Promise<void> {
  await query(`delete from forms where id = $1`, [id]);
}

export async function listResponses(formId: string): Promise<FormResponse[]> {
  const rows = await query(`select * from responses where form_id = $1 order by created_at desc limit 10000`, [formId]);
  return rows.map((r) => ({ id: String(r.id), answers: (json(r.answers) ?? {}) as Answers, createdAt: iso(r.created_at) }));
}

/** Saves checked answers; then, on Apiway, sends them on as a lead. */
export async function addResponse(form: Form, answers: Answers): Promise<void> {
  await query(`insert into responses (id, form_id, answers) values ($1, $2, $3::jsonb)`, [shortId() + shortId(), form.id, JSON.stringify(answers)]);
  if (!apiway.connected()) return;
  try {
    await apiway.leads.create({ form: form.title || "Form", fields: answerFields(form.questions, answers), source: { page: `/public/f/${form.slug}` } });
  } catch (e) {
    console.error("[forms] the response is saved, but Apiway did not take the lead:", (e as Error).message);
  }
}
