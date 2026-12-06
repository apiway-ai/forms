import { notFound } from "next/navigation";

import { btn, pageHeading, tableWrap, td, th, tr } from "@/apiway-kit/design-system";
import { Shell } from "@/components/Shell";
import { answerText } from "@/lib/forms/questions";
import { getForm, listResponses } from "@/lib/forms/store";

const when = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

/** Everyone's answers, newest first, one column per question; the whole table downloads as CSV. */
export default async function Responses({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const form = await getForm(id);
  if (!form) notFound();
  const responses = await listResponses(id);
  return (
    <Shell
      active="home"
      back={{ href: `/forms/${id}`, label: form.title || "Untitled form" }}
      action={responses.length ? <a className={btn} href={`/forms/${id}/responses/csv`} download>Download CSV</a> : undefined}
    >
      <h1 className={pageHeading}>
        Responses <span className="text-app-ink-muted tabular-nums">{responses.length}</span>
      </h1>
      {responses.length ? (
        <div className={tableWrap + " overflow-x-auto"}>
          <table className="w-full min-w-max">
            <thead>
              <tr>
                <th className={th + " whitespace-nowrap"}>Submitted (UTC)</th>
                {form.questions.map((q, i) => (
                  <th key={q.id} className={th + " max-w-[260px]"}>{q.title || `Question ${i + 1}`}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {responses.map((r) => (
                <tr key={r.id} className={tr}>
                  <td className={td + " whitespace-nowrap"}>{when(r.createdAt)}</td>
                  {form.questions.map((q) => (
                    <td key={q.id} className={td + " max-w-[260px] whitespace-pre-wrap [overflow-wrap:anywhere]"}>{answerText(r.answers[q.id]) || "—"}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-app-card bg-white px-5 py-10 text-center shadow-app-card-soft">
          <p className="text-[14px] text-app-ink-muted">
            No answers yet. Share the link: <a className="underline" href={`/public/f/${form.slug}`} target="_blank">/public/f/{form.slug}</a>
          </p>
        </div>
      )}
    </Shell>
  );
}
