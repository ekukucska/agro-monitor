import type { Metadata } from "next";
import FieldForm from "@/components/FieldForm";
import { createFieldAction } from "@/app/fields/actions";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Add field",
  robots: { index: false, follow: false },
};

export default async function NewFieldPage() {
  await requireSession();

  return (
    <>
      <h1 className="text-2xl font-semibold">Add field</h1>
      <FieldForm action={createFieldAction} />
    </>
  );
}
