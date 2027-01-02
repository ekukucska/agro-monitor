import InfoButton from "@/components/InfoButton";
import NdviChart from "@/components/NdviChart";
import { getToday } from "@/lib/dates";
import type { FieldView } from "@/lib/fields";
import { formatDate } from "@/lib/format";
import { findNdviDrop, getClearReadings, MIN_CLEAR_PERCENT } from "@/lib/ndvi";
import { listReadings } from "@/lib/satellite";

// The NDVI history of a field, with a warning after a sudden drop.
export default async function CropHealth({
  userId,
  field,
}: {
  userId: string;
  field: FieldView;
}) {
  const today = getToday(field);
  const readings = await listReadings(userId, field.id);
  const clear = getClearReadings(readings, today);
  const latest = clear.at(-1);
  const isDemoData = clear.some((reading) => reading.source === "demo");
  const warning = findNdviDrop({
    crop: field.crop,
    plantingDate: field.plantingDate,
    today,
    readings,
  });

  return (
    <section className="mt-8">
      <div className="flex items-center gap-1">
        <h2 className="text-xl font-semibold">
          Plant health index (NDVI){isDemoData && " – demo data"}
        </h2>
        <InfoButton term="ndvi" />
      </div>
      {warning && (
        <div
          role="status"
          className="mt-3 rounded border border-amber-500 bg-amber-50 p-4"
        >
          <p className="font-semibold">Warning: inspect the field</p>
          <p>
            The plant health index (NDVI) dropped by {warning.drop.toFixed(2)},
            from {warning.previous.ndviMean.toFixed(2)} on{" "}
            {formatDate(warning.previous.date)} to{" "}
            {warning.latest.ndviMean.toFixed(2)} on{" "}
            {formatDate(warning.latest.date)}. It shows that plants are struggling, not why, and does not change the
            irrigation advice.
          </p>
        </div>
      )}
      {!latest ? (
        <p className="mt-3 text-gray-600">No satellite data yet.</p>
      ) : (
        <>
          <p className="mt-3">
            Last clear image: {formatDate(latest.date)}, average plant health index
            (NDVI){" "}
            {latest.ndviMean.toFixed(2)}
          </p>
          <div className="mt-3 rounded border border-gray-300 bg-white p-4">
            <NdviChart
              readings={clear.map(({ date, ndviMean }) => ({ date, ndviMean }))}
            />
            <details className="mt-2 text-sm">
              <summary className="cursor-pointer">Show the values</summary>
              <table className="mt-2 w-full text-left">
                <thead>
                  <tr className="border-b border-gray-300">
                    <th className="py-1">Date</th>
                    <th>Average plant health index (NDVI)</th>
                    <th>Clear pixels</th>
                  </tr>
                </thead>
                <tbody>
                  {clear.map((reading) => (
                    <tr key={reading.date} className="border-b border-gray-200">
                      <td className="py-1">{formatDate(reading.date)}</td>
                      <td>{reading.ndviMean.toFixed(2)}</td>
                      <td>{reading.clearPercent} %</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </div>
          <p className="mt-2 text-sm text-gray-600">
            {isDemoData && "These values are invented demo data. "}
            Images with less than {MIN_CLEAR_PERCENT}% clear pixels are left
            out.
          </p>
        </>
      )}
    </section>
  );
}
