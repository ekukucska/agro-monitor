import { TIME_ZONE } from "@/lib/dates";
import type { FieldView } from "@/lib/fields";
import {
  calculateIrrigation,
  type IrrigationEntry,
  type IrrigationResult,
  type WeatherDay,
} from "@/lib/irrigation";
import { getWeather } from "@/lib/weather";

type Props = {
  userId: string;
  field: FieldView;
  irrigations: IrrigationEntry[];
};

const mm = (value: number) => `${value.toFixed(1)} mm`;

export default async function WaterAdvice({ userId, field, irrigations }: Props) {
  const weather = await getWeather(userId, field.id);
  if (!weather) return null;

  const { today, days, fetchedAt, refreshFailed } = weather;
  const result = calculateIrrigation({
    crop: field.crop,
    soil: field.soil,
    plantingDate: field.plantingDate,
    today,
    weather: days,
    irrigations,
  });
  const savedAt = fetchedAt?.toLocaleString("en-GB", {
    timeZone: TIME_ZONE,
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <>
      {refreshFailed && (
        <p
          role="status"
          className="mt-8 rounded border border-amber-500 bg-amber-50 p-3"
        >
          Open-Meteo could not be reached.{" "}
          {savedAt
            ? `Showing the weather saved on ${savedAt}.`
            : "There is no saved weather for this field yet."}
        </p>
      )}

      <section className="mt-8">
        <h2 className="text-xl font-semibold">Irrigation advice</h2>
        <AdviceBox result={result} areaHa={field.areaHa} />
        <p className="mt-2 text-sm text-gray-600">
          This advice is an estimate that supports the farmer&apos;s decision.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">Weather</h2>
        <div className="mt-3 grid gap-6 md:grid-cols-2">
          <WeatherTable
            title="Last 7 days"
            days={days.filter((day) => day.date < today).slice(-7)}
          />
          <WeatherTable
            title="Today and the next 7 days (forecast)"
            days={days.filter((day) => day.date >= today)}
            showProbability
          />
        </div>
        <p className="mt-2 text-sm text-gray-600">
          <a href="https://open-meteo.com/" className="underline">
            Weather data by Open-Meteo.com
          </a>{" "}
          (
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            className="underline"
          >
            CC BY 4.0
          </a>
          ){savedAt && `, updated ${savedAt}`}. Rain includes showers and snow.
        </p>
      </section>
    </>
  );
}

function AdviceBox({
  result,
  areaHa,
}: {
  result: IrrigationResult;
  areaHa: number;
}) {
  if (result.status === "out-of-season") {
    return (
      <p className="mt-3 rounded border border-gray-300 bg-white p-4">
        <strong>Out of season.</strong> There is advice only between planting
        and the end of the crop&apos;s season.
      </p>
    );
  }
  if (result.status === "missing-data") {
    const { dates } = result;
    return (
      <p className="mt-3 rounded border border-gray-300 bg-white p-4">
        <strong>Advice unavailable.</strong> There is no weather data for{" "}
        {dates.length === 1 ? "1 day" : `${dates.length} days`}:{" "}
        {dates.slice(0, 5).join(", ")}
        {dates.length > 5 && ` and ${dates.length - 5} more`}.
      </p>
    );
  }

  const { title, reason, amount } = describe(result);
  const numbers = [
    ["Water deficit now", mm(result.deficit)],
    ["Limit (RAW)", mm(result.raw)],
    ["Soil capacity (TAW)", mm(result.taw)],
    ["Crop coefficient (Kc)", result.kc.toFixed(2)],
  ];
  return (
    <div className="mt-3 rounded border border-gray-300 bg-white p-4">
      <p className="text-lg font-semibold">{title}</p>
      {amount !== undefined && (
        <p className="font-medium">
          Amount: {mm(amount)}, which is{" "}
          {Math.round(amount * 10 * areaHa).toLocaleString("en-GB")} m³ for this
          field
        </p>
      )}
      <p className="mt-1">{reason}</p>
      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {numbers.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-gray-600">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      {result.projection.length > 0 && (
        <table className="mt-4 w-full text-left text-sm">
          <caption className="text-left font-medium">
            Expected deficit in the coming days
          </caption>
          <thead>
            <tr className="border-b border-gray-300">
              <th className="py-1">Date</th>
              <th>Without rain</th>
              <th>With likely rain</th>
            </tr>
          </thead>
          <tbody>
            {result.projection.map((day) => (
              <tr key={day.date} className="border-b border-gray-200">
                <td className="py-1">{day.date}</td>
                <td>{mm(day.dry)}</td>
                <td>{mm(day.likely)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function describe(result: Extract<IrrigationResult, { status: "ok" }>): {
  title: string;
  reason: string;
  amount?: number;
} {
  const { advice, deficit, raw, projection } = result;
  switch (advice.action) {
    case "irrigate-now":
      return {
        title: "Irrigate now",
        reason:
          "The deficit is above the limit, and likely rain will not bring it back below the limit within 2 days.",
        amount: advice.mm,
      };
    case "irrigate-by":
      return {
        title: `Irrigate by ${projection[advice.day - 1].date} (day ${advice.day})`,
        reason:
          "The deficit is still within the limit, but it is expected to go above it on that day.",
        amount: advice.mm,
      };
    case "wait-for-rain":
      return {
        title: "Wait for rain",
        reason:
          deficit > raw
            ? "The deficit is above the limit, but likely rain should bring it back within 2 days."
            : "Without rain the deficit would go above the limit, but likely rain should prevent that.",
      };
    case "no-need":
      return {
        title: "No need to irrigate",
        reason:
          "The deficit stays within the limit in the coming days, even without rain.",
      };
  }
}

function WeatherTable({
  title,
  days,
  showProbability = false,
}: {
  title: string;
  days: WeatherDay[];
  showProbability?: boolean;
}) {
  const show = (value: number | null, unit: string) =>
    value === null ? "no data" : `${value} ${unit}`;
  return (
    <table className="w-full self-start text-left text-sm">
      <caption className="text-left text-base font-medium">{title}</caption>
      <thead>
        <tr className="border-b border-gray-300">
          <th className="py-1">Date</th>
          <th>Rain</th>
          {showProbability && <th>Chance of rain</th>}
          <th>ET0</th>
        </tr>
      </thead>
      <tbody>
        {days.map((day) => (
          <tr key={day.date} className="border-b border-gray-200">
            <td className="py-1">{day.date}</td>
            <td>{show(day.rainMm, "mm")}</td>
            {showProbability && <td>{show(day.rainProbability, "%")}</td>}
            <td>{show(day.et0Mm, "mm")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
