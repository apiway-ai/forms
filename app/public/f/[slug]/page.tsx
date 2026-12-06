import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { FormRunner } from "@/components/forms/FormRunner";
import { getFormBySlug } from "@/lib/forms/store";
import { formsConfig } from "@/forms.config";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const form = await getFormBySlug((await params).slug);
  return { title: form?.title || "Form", robots: { index: false } };
}

/** The public form — open to everyone (everything under /public is). One question at a time. */
export default async function PublicForm({ params }: Props) {
  const form = await getFormBySlug((await params).slug);
  if (!form) notFound();
  return (
    <FormRunner
      slug={form.slug}
      title={form.title || "Form"}
      description={form.description}
      questions={form.questions}
      thanks={form.thanks || formsConfig.thanks}
      words={{ start: formsConfig.start, ok: formsConfig.ok, submit: formsConfig.submit }}
    />
  );
}
