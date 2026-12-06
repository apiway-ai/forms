import Link from "next/link";

import { btn, pageHeading, tableWrap, td, th, tr } from "@/apiway-kit/design-system";
import { Shell } from "@/components/Shell";
import { createFormAction } from "@/lib/forms/actions";
import { listForms } from "@/lib/forms/store";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

/** Forms: each with its public link and how many people answered. */
export default async function Home() {
  const forms = await listForms();
  const create = (
    <form action={createFormAction}>
      <button className={btn} type="submit">New form</button>
    </form>
  );
  return (
    <Shell active="home" action={create}>
      <h1 className={pageHeading}>Forms</h1>
      {forms.length ? (
        <div className={tableWrap}>
          <table className="w-full table-fixed">
            <thead>
              <tr>
                <th className={th + " w-[45%]"}>Form</th>
                <th className={th}>Responses</th>
                <th className={th + " hidden sm:table-cell"}>Public link</th>
                <th className={th + " hidden sm:table-cell"}>Created</th>
              </tr>
            </thead>
            <tbody>
              {forms.map((f) => (
                <tr key={f.id} className={tr}>
                  <td className={td + " truncate"}>
                    <Link className="font-medium text-app-foreground hover:underline" href={`/forms/${f.id}`}>{f.title || "Untitled form"}</Link>
                    <span className="ml-2 text-app-ink-muted">{f.questions.length} question{f.questions.length === 1 ? "" : "s"}</span>
                  </td>
                  <td className={td + " tabular-nums"}>
                    <Link className="hover:underline" href={`/forms/${f.id}/responses`}>{f.responses}</Link>
                  </td>
                  <td className={td + " hidden truncate sm:table-cell"}>
                    <Link className="underline" href={`/public/f/${f.slug}`} target="_blank">/public/f/{f.slug}</Link>
                  </td>
                  <td className={td + " hidden sm:table-cell"}>{day(f.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-app-card bg-white px-5 py-10 text-center shadow-app-card-soft">
          <p className="mb-4 text-[14px] text-app-ink-muted">Make a form, share its link, and the answers land here.</p>
          <form action={createFormAction}>
            <button className={btn} type="submit">Create a form</button>
          </form>
        </div>
      )}
    </Shell>
  );
}
