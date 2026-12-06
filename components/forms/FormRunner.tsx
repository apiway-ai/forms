"use client";

import { useEffect, useRef, useState, useTransition } from "react";

import { btn, btnGhost } from "@/apiway-kit/design-system";
import { checkAnswer, hasOptions, type Answer, type Answers, type Question } from "@/lib/forms/questions";

type Words = { start: string; ok: string; submit: string };

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const field = "w-full border-0 border-b-2 border-app-rule bg-transparent px-0 py-2 text-[22px] text-app-foreground outline-none placeholder:text-app-ink-muted/60 focus:border-app-foreground";

/**
 * One question at a time: a welcome screen, then each question big on the screen, Enter or OK to go on, Back to
 * return, a progress bar on top, a thank-you screen at the end. Letter keys pick a choice (Y / N for yes-no).
 */
export function FormRunner({ slug, title, description, questions, thanks, words }: { slug: string; title: string; description: string; questions: Question[]; thanks: string; words: Words }) {
  const [step, setStep] = useState(-1); // -1 welcome · 0..n-1 questions · n done
  const [answers, setAnswers] = useState<Answers>({});
  const [error, setError] = useState<string | null>(null);
  const [website, setWebsite] = useState(""); // the hidden field people never fill
  const [busy, start] = useTransition();
  const n = questions.length;
  const q = step >= 0 && step < n ? questions[step] : null;

  const setAnswer = (id: string, value: Answer) => {
    setAnswers((a) => ({ ...a, [id]: value }));
    setError(null);
  };

  const submit = (all: Answers) =>
    start(async () => {
      const r = (await fetch(`/public/f/${encodeURIComponent(slug)}/submit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers: all, website }) })
        .then((res) => res.json())
        .catch(() => ({ ok: false, errors: { form: "Something went wrong. Please try again." } }))) as { ok: true } | { ok: false; errors: Record<string, string> };
      if (r.ok) return setStep(n);
      const first = questions.findIndex((x) => r.errors[x.id]);
      if (first >= 0) setStep(first);
      setError(first >= 0 ? r.errors[questions[first].id] : (r.errors.form ?? "Something went wrong. Please try again."));
    });

  /** Goes on from the current screen; `value` is a choice just picked, before the state has it. */
  const next = (value?: Answer) => {
    if (busy) return;
    if (step === -1) return setStep(0);
    if (!q) return;
    const all = value === undefined ? answers : { ...answers, [q.id]: value };
    const { error: problem } = checkAnswer(q, all[q.id]);
    if (problem) return setError(problem);
    setError(null);
    if (step === n - 1) submit(all);
    else setStep(step + 1);
  };
  const back = () => {
    setError(null);
    setStep((s) => Math.max(-1, s - 1));
  };

  // One keyboard listener; the ref always holds this render's handler.
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onKey = useRef<(e: KeyboardEvent) => void>(() => {});
  onKey.current = (e) => {
    const target = e.target as HTMLElement;
    if (e.key === "Enter" && !e.shiftKey && target.tagName !== "BUTTON") {
      e.preventDefault();
      next();
      return;
    }
    if (!q || e.metaKey || e.ctrlKey || e.altKey || target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
    const key = e.key.toUpperCase();
    if (q.type === "yesno" && (key === "Y" || key === "N")) pick(key === "Y" ? "Yes" : "No");
    else if (hasOptions(q.type)) {
      const option = q.options?.[LETTERS.indexOf(key)];
      if (key.length === 1 && option) pick(option);
    }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => onKey.current(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  /** A click or a letter on a choice: single choice and yes-no go on by themselves, multiple choice toggles. */
  function pick(option: string) {
    if (!q) return;
    if (q.type === "multi") {
      const now = Array.isArray(answers[q.id]) ? (answers[q.id] as string[]) : [];
      setAnswer(q.id, now.includes(option) ? now.filter((o) => o !== option) : [...now, option]);
      return;
    }
    setAnswer(q.id, option);
    if (pending.current) return; // a second click while the first one is going on
    pending.current = setTimeout(() => {
      pending.current = null;
      next(option);
    }, 250);
  }

  const value = q ? answers[q.id] : undefined;
  const text = typeof value === "string" ? value : "";
  const progress = step < 0 ? 0 : Math.round((Math.min(step, n) / Math.max(n, 1)) * 100);

  return (
    <main className="flex min-h-screen flex-col">
      <div className="h-1 w-full bg-app-rule/40" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-1 bg-app-foreground transition-[width] duration-300" style={{ width: `${progress}%` }} />
      </div>
      <input name="website" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-5 py-12">
        {step === -1 ? (
          <div>
            <h1 className="text-balance text-3xl font-semibold text-app-foreground">{title}</h1>
            {description ? <p className="mt-3 whitespace-pre-line text-[17px] text-app-ink-muted">{description}</p> : null}
            {n ? (
              <div className="mt-8 flex items-center gap-3">
                <button type="button" className={btn} onClick={() => next()}>{words.start}</button>
                <span className="text-[13px] text-app-ink-muted">press Enter ↵</span>
              </div>
            ) : (
              <p className="mt-8 text-[15px] text-app-ink-muted">This form has no questions yet.</p>
            )}
          </div>
        ) : step >= n ? (
          <div>
            <p className="whitespace-pre-line text-balance text-2xl font-semibold text-app-foreground">{thanks}</p>
          </div>
        ) : q ? (
          <div key={q.id}>
            <p className="mb-2 text-[14px] text-app-ink-muted">
              {step + 1} of {n}
            </p>
            <h2 className="text-balance text-2xl font-semibold text-app-foreground">
              {q.title || `Question ${step + 1}`}
              {q.required ? <span className="text-app-ink-muted"> *</span> : null}
            </h2>
            <div className="mt-6">
              {q.type === "long" ? (
                <>
                  <textarea
                    className={field + " min-h-[120px] resize-y"}
                    value={text}
                    autoFocus
                    placeholder="Type your answer here…"
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                  />
                  <p className="mt-1 text-[12px] text-app-ink-muted">Shift + Enter for a new line</p>
                </>
              ) : hasOptions(q.type) || q.type === "yesno" ? (
                <div className="flex flex-col gap-2">
                  {(q.type === "yesno" ? ["Yes", "No"] : (q.options ?? [])).map((option, i) => {
                    const on = Array.isArray(value) ? value.includes(option) : value === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => pick(option)}
                        aria-pressed={on}
                        className={`flex w-full items-center gap-3 rounded-app-lg border px-4 py-3 text-left text-[16px] transition-colors ${on ? "border-app-foreground bg-app-foreground text-app-bg" : "border-app-rule bg-white text-app-foreground hover:border-app-foreground"}`}
                      >
                        <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border text-[12px] ${on ? "border-app-bg" : "border-app-rule"}`}>{q.type === "yesno" ? option[0] : LETTERS[i]}</span>
                        {option}
                      </button>
                    );
                  })}
                  {q.type === "multi" ? <p className="text-[12px] text-app-ink-muted">Choose as many as you like</p> : null}
                </div>
              ) : (
                <input
                  className={field}
                  value={text}
                  autoFocus
                  type={q.type === "email" ? "email" : q.type === "phone" ? "tel" : "text"}
                  inputMode={q.type === "number" ? "decimal" : undefined}
                  autoComplete={q.type === "email" ? "email" : q.type === "phone" ? "tel" : "off"}
                  placeholder={q.type === "email" ? "name@example.com" : q.type === "phone" ? "+1 555 123 4567" : q.type === "number" ? "0" : "Type your answer here…"}
                  onChange={(e) => setAnswer(q.id, e.target.value)}
                />
              )}
            </div>
            {error ? (
              <p className="mt-3 text-[14px] text-app-danger-ink" role="alert">
                {error}
              </p>
            ) : null}
            <div className="mt-6 flex items-center gap-3">
              <button type="button" className={btn} disabled={busy} onClick={() => next()}>
                {step === n - 1 ? words.submit : words.ok}
              </button>
              <button type="button" className={btnGhost} disabled={busy} onClick={back}>
                Back
              </button>
              {busy ? <span className="text-[13px] text-app-ink-muted">Sending…</span> : <span className="hidden text-[13px] text-app-ink-muted sm:inline">press Enter ↵</span>}
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
