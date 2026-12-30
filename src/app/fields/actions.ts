"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { validateFieldInput, type FieldErrors } from "@/lib/field-input";
import { todayInRomania } from "@/lib/dates";
import { createField, deleteField, getField, updateField } from "@/lib/fields";
import {
  validateIrrigationInput,
  type IrrigationErrors,
} from "@/lib/irrigation-input";
import { addIrrigation, deleteIrrigation } from "@/lib/irrigations";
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

export async function addIrrigationAction(
  fieldId: string,
  formData: FormData,
): Promise<IrrigationErrors> {
  const session = await requireSession();
  const field = await getField(session.user.id, fieldId);
  if (!field) notFound();

  const result = validateIrrigationInput(
    formData,
    field.plantingDate,
    todayInRomania(),
  );
  if (result.errors) return result.errors;

  if (!(await addIrrigation(session.user.id, fieldId, result.data))) notFound();
  revalidatePath("/fields", "layout");
  return {};
}

export async function deleteIrrigationAction(fieldId: string, id: string) {
  const session = await requireSession();
  // If the entry is already gone, refreshing the page is enough.
  await deleteIrrigation(session.user.id, fieldId, id);
  revalidatePath("/fields", "layout");
}
