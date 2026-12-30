import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FieldForm from "@/components/FieldForm";
import { updateFieldAction } from "@/app/fields/actions";
import { getField } from "@/lib/fields";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Edit field",
  robots: { index: false, follow: false },
};

export default async function EditFieldPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const field = await getField(session.user.id, id);
  if (!field) notFound();

  return (
    <>
      <Link href={`/fields/${field.id}`} className="text-green-800 underline">
        Back to the field
      </Link>
      <h1 className="mt-4 text-2xl font-semibold">Edit field</h1>
      <FieldForm action={updateFieldAction.bind(null, field.id)} field={field} />
    </>
  );
}
