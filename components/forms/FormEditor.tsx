"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { btn, btnGhost, card, ConfirmDialog, iconButton, input, label, Select, Switch, textarea, useToast } from "@/apiway-kit/design-system";
import { deleteFormAction, saveFormAction } from "@/lib/forms/actions";
import { hasOptions, QUESTION_TYPES, shortId, type Question, type QuestionType } from "@/lib/forms/questions";

type Draft = Question & { optionsText: string };
type FormValues = { id: string; slug: string; title: string; description: string; thanks: string; questions: Question[] };

const TYPE_OPTIONS = QUESTION_TYPES.map((t) => ({ value: t.type, label: t.label }));
const toDraft = (q: Question): Draft => ({ ...q, optionsText: (q.options ?? []).join("\n") });

/** The form editor: title, intro, questions in order (type, words, required, choices), the thank-you message. */
export function FormEditor({ form }: { form: FormValues }) {
  const toast = useToast();
  const [title, setTitle] = useState(form.title);
  const [description, setDescription] = useState(form.description);
  const [thanks, setThanks] = useState(form.thanks);
  const [questions, setQuestions] = useState<Draft[]>(form.questions.map(toDraft));
  const [newType, setNewType] = useState<QuestionType>("short");
  const [dirty, setDirty] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, start] = useTransition();
  const link = `/public/f/${form.slug}`;

  const touch = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setDirty(true);
  };
  const update = (i: number, patch: Partial<Draft>) => touch(setQuestions)(questions.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const move = (i: number, by: number) => {
    const next = [...questions];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    touch(setQuestions)(next);
  };
  const add = () =>
    touch(setQuestions)([...questions, { id: shortId(), type: newType, title: "", required: false, optionsText: hasOptions(newType) ? "Option 1\nOption 2" : "" }]);

  const save = () =>
    start(async () => {
      const payload = questions.map(({ optionsText, ...q }) => (hasOptions(q.type) ? { ...q, options: optionsText.split("\n") } : q));
      await saveFormAction(form.id, { title, description, thanks, questions: payload });
      setDirty(false);
      toast("Form saved");
    });
  const copy = async () => {
    await navigator.clipboard.writeText(window.location.origin + link);
    toast("Link copied");
  };

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className={card}>
        <span className={label}>Title</span>
        <input className={input} value={title} onChange={(e) => touch(setTitle)(e.target.value)} placeholder="What the form is about" />
        <span className={label + " mt-4"}>Intro (optional)</span>
        <textarea className={textarea + " min-h-[72px]"} value={description} onChange={(e) => touch(setDescription)(e.target.value)} placeholder="One line people read before they start" />
        <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px]">
          <span className="text-app-ink-muted">Public link:</span>
          <a className="underline" href={link} target="_blank" rel="noreferrer">{link}</a>
          <button type="button" className="text-app-ink-muted underline" onClick={copy}>Copy</button>
        </div>
      </div>

      {questions.map((q, i) => (
        <div key={q.id} className={card}>
          <div className="mb-3 flex items-center gap-2">
            <span className="text-[13px] font-medium text-app-ink-muted tabular-nums">{i + 1}</span>
            <div className="w-48">
              <Select ariaLabel="Question type" value={q.type} options={TYPE_OPTIONS} onChange={(v) => update(i, { type: v as QuestionType, optionsText: q.optionsText || (hasOptions(v as QuestionType) ? "Option 1\nOption 2" : "") })} />
            </div>
            <div className="ml-auto flex items-center gap-1">
              <button type="button" className={iconButton} aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
              <button type="button" className={iconButton} aria-label="Move down" disabled={i === questions.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
              <button type="button" className={iconButton} aria-label="Delete question" onClick={() => touch(setQuestions)(questions.filter((_, j) => j !== i))}><Trash2 size={16} /></button>
            </div>
          </div>
          <input className={input} value={q.title} onChange={(e) => update(i, { title: e.target.value })} placeholder="Your question" />
          {hasOptions(q.type) ? (
            <>
              <span className={label + " mt-3"}>Choices, one per line</span>
              <textarea className={textarea + " min-h-[96px]"} value={q.optionsText} onChange={(e) => update(i, { optionsText: e.target.value })} />
            </>
          ) : null}
          <div className="mt-3 flex items-center gap-2 text-[13px] text-app-foreground">
            <Switch on={q.required} onToggle={(v) => update(i, { required: v })} ariaLabel="Required" /> Required
          </div>
        </div>
      ))}

      <div className={card + " flex flex-wrap items-center gap-2"}>
        <div className="w-48">
          <Select ariaLabel="New question type" value={newType} options={TYPE_OPTIONS} onChange={(v) => setNewType(v as QuestionType)} />
        </div>
        <button type="button" className={btnGhost} onClick={add}>Add question</button>
      </div>

      <div className={card}>
        <span className={label}>Thank-you message</span>
        <textarea className={textarea + " min-h-[72px]"} value={thanks} onChange={(e) => touch(setThanks)(e.target.value)} placeholder="Thank you! Your answers are in." />
      </div>

      <div className="sticky bottom-4 flex flex-wrap items-center gap-2">
        <button type="button" className={btn} disabled={busy || !dirty} onClick={save}>{dirty ? "Save" : "Saved"}</button>
        <button type="button" className={btnGhost + " ml-auto"} onClick={() => setConfirmDelete(true)}>Delete form</button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this form?"
        description="The form and all its responses go away. The public link stops working."
        confirmLabel="Delete"
        onConfirm={() => start(() => deleteFormAction(form.id))}
        onClose={() => setConfirmDelete(false)}
      />
    </div>
  );
}
