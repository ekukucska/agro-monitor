import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import DeleteFieldButton from "@/components/DeleteFieldButton";
import FieldMap from "@/components/FieldMap";
import IrrigationLog from "@/components/IrrigationLog";
import WaterAdvice from "@/components/WaterAdvice";
import {
  addIrrigationAction,
  deleteFieldAction,
  deleteIrrigationAction,
} from "@/app/fields/actions";
import { crops, soils } from "@/lib/crops";
import { todayInRomania } from "@/lib/dates";
import { getField } from "@/lib/fields";
import { listIrrigations } from "@/lib/irrigations";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Field details",
  robots: { index: false, follow: false },
};

export default async function FieldPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const field = await getField(session.user.id, id);
  if (!field) notFound();
  const irrigations = await listIrrigations(session.user.id, field.id);

  const details = [
    ["Area", `${field.areaHa} ha`],
    ["Crop", crops[field.crop]],
    ["Soil type", soils[field.soil]],
    ["Planting date", field.plantingDate],
  ];

  return (
    <>
      <Link href="/fields" className="text-green-800 underline">
        Back to my fields
      </Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="min-w-0 text-2xl font-semibold break-words">
          {field.name}
        </h1>
        <div className="flex gap-3">
          <Link
            href={`/fields/${field.id}/edit`}
            className="rounded border border-green-700 px-4 py-2 font-medium text-green-800 hover:bg-green-50"
          >
            Edit
          </Link>
          <DeleteFieldButton action={deleteFieldAction.bind(null, field.id)} />
        </div>
      </div>
      <dl className="my-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {details.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-gray-600">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <FieldMap polygon={field.geometry} />
      {/* The rest of the page does not wait for the weather download. */}
      <Suspense fallback={<p className="mt-8">Loading weather…</p>}>
        <WaterAdvice
          userId={session.user.id}
          field={field}
          irrigations={irrigations}
        />
      </Suspense>
      <IrrigationLog
        entries={irrigations}
        plantingDate={field.plantingDate}
        today={todayInRomania()}
        addAction={addIrrigationAction.bind(null, field.id)}
        deleteAction={deleteIrrigationAction.bind(null, field.id)}
      />
    </>
  );
}
