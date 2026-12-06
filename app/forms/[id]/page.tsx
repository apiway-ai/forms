import Link from "next/link";
import { notFound } from "next/navigation";

import { btnGhost, pageHeading } from "@/apiway-kit/design-system";
import { FormEditor } from "@/components/forms/FormEditor";
import { Shell } from "@/components/Shell";
import { getForm } from "@/lib/forms/store";

/** The form editor: its words, the questions in order, the thank-you message. */
export default async function EditForm({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const form = await getForm(id);
  if (!form) notFound();
  return (
    <Shell active="home" back={{ href: "/", label: "Forms" }} action={<Link className={btnGhost} href={`/forms/${id}/responses`}>Responses ({form.responses})</Link>}>
      <h1 className={pageHeading}>Edit form</h1>
      <FormEditor form={{ id: form.id, slug: form.slug, title: form.title, description: form.description, thanks: form.thanks, questions: form.questions }} />
    </Shell>
  );
}
