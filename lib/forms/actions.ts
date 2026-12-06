"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireViewer } from "@/lib/viewer";

import { createForm, deleteForm, saveForm } from "./store";

export async function createFormAction(): Promise<void> {
  await requireViewer();
  const id = await createForm();
  redirect(`/forms/${id}`);
}

export async function saveFormAction(id: string, input: { title: string; description: string; thanks: string; questions: unknown }): Promise<void> {
  await requireViewer();
  await saveForm(id, input);
  revalidatePath("/");
  revalidatePath(`/forms/${id}`);
}

export async function deleteFormAction(id: string): Promise<void> {
  await requireViewer();
  await deleteForm(id);
  revalidatePath("/");
  redirect("/");
}

/**
 * The public form's submit. Open to everyone on purpose; the answers are checked again here. A filled hidden field
 * means a bot: it is told «done» and nothing is saved.
 */
