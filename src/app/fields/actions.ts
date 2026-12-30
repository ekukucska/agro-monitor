"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { validateFieldInput, type FieldErrors } from "@/lib/field-input";
import { createField, deleteField, updateField } from "@/lib/fields";
import { requireSession } from "@/lib/session";

// Actions can be called without opening the page first, so each one checks
// the session itself.

export async function createFieldAction(
  _previous: FieldErrors,
  formData: FormData,
): Promise<FieldErrors> {
  const session = await requireSession();
  const result = validateFieldInput(formData);
  if (result.errors) return result.errors;

  const id = await createField(session.user.id, result.data);
  revalidatePath("/fields", "layout");
  redirect(`/fields/${id}`);
}

export async function updateFieldAction(
  id: string,
  _previous: FieldErrors,
  formData: FormData,
): Promise<FieldErrors> {
  const session = await requireSession();
  const result = validateFieldInput(formData);
  if (result.errors) return result.errors;

  if (!(await updateField(session.user.id, id, result.data))) notFound();
  revalidatePath("/fields", "layout");
  redirect(`/fields/${id}`);
}

export async function deleteFieldAction(id: string) {
  const session = await requireSession();
  if (!(await deleteField(session.user.id, id))) notFound();
  revalidatePath("/fields", "layout");
  redirect("/fields");
}
