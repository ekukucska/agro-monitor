// Loads the weather of a field and refreshes it when it is old.
import { dbConnect } from "@/lib/mongodb";
import { getToday, toDate, toText } from "@/lib/dates";
import { getField, type FieldView } from "@/lib/fields";
import { getSeasonEnd, type WeatherDay } from "@/lib/irrigation";
import { fetchWeather, getNeededDates } from "@/lib/open-meteo";
import WeatherDaily from "@/models/WeatherDaily";

const MAX_AGE_MS = 12 * 60 * 60 * 1000;

// Returns null if this user has no such field.
export async function getWeather(userId: string, fieldId: string) {
  const field = await getField(userId, fieldId);
  if (!field) return null;

  const today = getToday(field);
  const seasonEnd = getSeasonEnd(field.crop, field.plantingDate);
  const dates = getNeededDates(field.plantingDate, seasonEnd, today);

  let saved = await loadDays(field.id, dates);
  let refreshFailed = false;
  // Demo fields only use the weather saved by the seed command.
  if (!field.isDemo && needsRefresh(saved, dates)) {
    const days = await fetchWeather(field.geometry, dates, today).catch(
      (error: unknown) => {
        console.error("Weather refresh failed:", error);
        return null;
      },
    );
    if (days) {
      await saveDays(userId, field, days, today);
      saved = await loadDays(field.id, dates);
    } else {
      refreshFailed = true;
    }
  }

  const byDate = new Map(saved.map((day) => [day.date, day]));
  const fetchTimes = saved.map((day) => day.fetchedAt.getTime());
  return {
    today,
    refreshFailed,
    // The oldest time, so the page never looks fresher than it is.
    fetchedAt: fetchTimes.length > 0 ? new Date(Math.min(...fetchTimes)) : null,
    days: dates.map(
      (date): WeatherDay =>
        byDate.get(date) ?? {
          date,
          rainMm: null,
          et0Mm: null,
          rainProbability: null,
        },
    ),
  };
}

async function loadDays(fieldId: string, dates: string[]) {
  await dbConnect();
  const days = await WeatherDaily.find({
    fieldId,
    date: { $gte: toDate(dates[0]), $lte: toDate(dates[dates.length - 1]) },
  }).lean();
  return days.map((day) => ({
    date: toText(day.date),
    rainMm: day.rainMm,
    et0Mm: day.et0Mm,
    rainProbability: day.rainProbability,
    fetchedAt: day.fetchedAt,
  }));
}

function needsRefresh(saved: { fetchedAt: Date }[], dates: string[]) {
  const oldestAllowed = Date.now() - MAX_AGE_MS;
  return (
    saved.length < dates.length ||
    saved.some((day) => day.fetchedAt.getTime() < oldestAllowed)
  );
}

async function saveDays(
  userId: string,
  field: FieldView,
  days: WeatherDay[],
  today: string,
) {
  // The field may have been moved or deleted during the download. Then this
  // weather belongs to the old field, so drop it.
  const current = await getField(userId, field.id);
  if (
    !current ||
    current.plantingDate !== field.plantingDate ||
    JSON.stringify(current.geometry) !== JSON.stringify(field.geometry)
  ) {
    return;
  }

  const fetchedAt = new Date();
  await WeatherDaily.init(); // make sure the unique index exists
  await WeatherDaily.bulkWrite(
    days.map(({ date, ...values }) => ({
      updateOne: {
        filter: { fieldId: field.id, date: toDate(date) },
        update: { $set: { ...values, isForecast: date >= today, fetchedAt } },
        upsert: true,
      },
    })),
  );
}
