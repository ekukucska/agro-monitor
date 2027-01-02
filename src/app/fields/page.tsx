import type { Metadata } from "next";
import Link from "next/link";
import { crops } from "@/lib/crops";
import { listFields } from "@/lib/fields";
import { formatDate } from "@/lib/format";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "My fields",
  robots: { index: false, follow: false },
};

export default async function FieldsPage() {
  const session = await requireSession();
  const fields = await listFields(session.user.id);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">My fields</h1>
        <Link
          href="/fields/new"
          className="rounded bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800"
        >
          Add field
        </Link>
      </div>
      {fields.length === 0 ? (
        <p className="mt-4">
          Welcome, {session.user.name}! You have not added any fields yet.
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {fields.map((field) => (
            <li
              key={field.id}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded border border-gray-300 bg-white p-4"
            >
              <div>
                <Link
                  href={`/fields/${field.id}`}
                  className="font-medium break-words text-green-800 underline"
                >
                  {field.name}
                </Link>
                <p className="text-sm text-gray-600">
                  {crops[field.crop]}, {field.areaHa} hectares, planted{" "}
                  {formatDate(field.plantingDate)}
                </p>
              </div>
              <Link
                href={`/fields/${field.id}/edit`}
                aria-label={`Edit ${field.name}`}
                className="text-green-800 underline"
              >
                Edit
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
