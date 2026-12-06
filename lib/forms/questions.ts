/**
 * Questions, answers and the CSV — pure, no database. The public form checks answers with these in the browser,
 * and the server checks them again with the same functions before it saves.
 */

export const QUESTION_TYPES = [
  { type: "short", label: "Short text" },
  { type: "long", label: "Long text" },
  { type: "email", label: "Email" },
  { type: "phone", label: "Phone" },
  { type: "number", label: "Number" },
  { type: "choice", label: "Single choice" },
  { type: "multi", label: "Multiple choice" },
  { type: "yesno", label: "Yes / No" },
] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number]["type"];
export type Question = { id: string; type: QuestionType; title: string; required: boolean; options?: string[] };
export type Answer = string | string[];
export type Answers = Record<string, Answer>;

const TYPES = new Set<string>(QUESTION_TYPES.map((q) => q.type));
const MAX_LEN: Partial<Record<QuestionType, number>> = { short: 500, long: 10_000, email: 254, phone: 30, number: 40 };

export const hasOptions = (type: QuestionType) => type === "choice" || type === "multi";
export const shortId = () => Math.random().toString(36).slice(2, 10);
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const isPhone = (v: string) => /^\+?[0-9 ().-]{6,30}$/.test(v) && v.replace(/\D/g, "").length >= 6;

/** The questions from the editor, made safe: known types, trimmed words, options only where they belong. */
export function cleanQuestions(raw: unknown): Question[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: Question[] = [];
  for (const r of raw.slice(0, 100)) {
    if (!r || typeof r !== "object") continue;
    const q = r as Record<string, unknown>;
    const type = String(q.type) as QuestionType;
    if (!TYPES.has(type)) continue;
    let id = String(q.id ?? "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 20) || shortId();
    while (seen.has(id)) id = shortId();
    seen.add(id);
    const question: Question = { id, type, title: String(q.title ?? "").trim().slice(0, 300), required: q.required === true };
    if (hasOptions(type)) {
      const opts = Array.isArray(q.options) ? q.options.map((o) => String(o).trim().slice(0, 200)).filter(Boolean) : [];
      question.options = [...new Set(opts)].slice(0, 30);
    }
    out.push(question);
  }
  return out;
}

/** One answer checked against its question: the clean value (null when empty) or what is wrong, in plain words. */
export function checkAnswer(q: Question, raw: unknown): { value: Answer | null; error: string | null } {
  const empty = { value: null, error: q.required ? "Please answer this question." : null };
  if (q.type === "multi") {
    const picked = Array.isArray(raw) ? raw.map(String).filter(Boolean) : [];
    if (!picked.length) return empty;
    if (picked.some((p) => !q.options?.includes(p))) return { value: null, error: "Pick from the choices." };
    return { value: [...new Set(picked)], error: null };
  }
  const v = typeof raw === "string" ? raw.trim() : raw == null ? "" : String(raw).trim();
  if (!v) return empty;
  const max = MAX_LEN[q.type];
  if (max && v.length > max) return { value: null, error: `Please keep it under ${max} characters.` };
  if (q.type === "email" && !isEmail(v)) return { value: null, error: "That does not look like an email address." };
  if (q.type === "phone" && !isPhone(v)) return { value: null, error: "That does not look like a phone number." };
  if (q.type === "number" && !Number.isFinite(Number(v.replace(",", ".")))) return { value: null, error: "Please type a number." };
  if (q.type === "choice" && !q.options?.includes(v)) return { value: null, error: "Pick one of the choices." };
  if (q.type === "yesno" && v !== "Yes" && v !== "No") return { value: null, error: "Pick Yes or No." };
  return { value: q.type === "number" ? v.replace(",", ".") : v, error: null };
}

/** Every answer of a form: the clean ones to save and the errors by question id (empty when all is well). */
export function checkAnswers(questions: Question[], raw: Record<string, unknown>): { answers: Answers; errors: Record<string, string> } {
  const answers: Answers = {};
  const errors: Record<string, string> = {};
  for (const q of questions) {
    const { value, error } = checkAnswer(q, raw[q.id]);
    if (error) errors[q.id] = error;
    else if (value !== null) answers[q.id] = value;
  }
  return { answers, errors };
}

export const answerText = (a: Answer | undefined) => (Array.isArray(a) ? a.join("; ") : (a ?? ""));
const titleOf = (q: Question, i: number) => q.title || `Question ${i + 1}`;

/** The answers as label → text, for a lead on Apiway (Telegram, Google Sheets). Repeated titles get a number. */
export function answerFields(questions: Question[], answers: Answers): Record<string, string> {
  const fields: Record<string, string> = {};
  questions.forEach((q, i) => {
    if (answers[q.id] === undefined) return;
    let key = titleOf(q, i);
    for (let n = 2; key in fields; n++) key = `${titleOf(q, i)} (${n})`;
    fields[key] = answerText(answers[q.id]);
  });
  return fields;
}

/**
 * One CSV cell. Quotes when needed; a cell that a spreadsheet would run as a formula (=, +, -, @) gets a leading
 * apostrophe — the answers come from strangers. Plain numbers and phone numbers stay as they are.
 */
export function csvCell(value: string): string {
  let v = value;
  if (/^[=+\-@\t\r]/.test(v) && !/^[+-]?\d[\d\s().-]*$/.test(v)) v = "'" + v;
  return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** The responses as a CSV file: «Submitted at» then one column per question, in the form's order. */
export function responsesCsv(questions: Question[], responses: { createdAt: string; answers: Answers }[]): string {
  const rows = [["Submitted at", ...questions.map(titleOf)], ...responses.map((r) => [r.createdAt, ...questions.map((q) => answerText(r.answers[q.id]))])];
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
