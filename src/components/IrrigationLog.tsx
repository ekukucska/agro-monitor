"use client";

import { useState, useTransition, type FormEvent } from "react";
import { formatDate, formatMm } from "@/lib/format";
import {
  MAX_IRRIGATION_MM,
  type IrrigationErrors,
} from "@/lib/irrigation-input";
import type { IrrigationView } from "@/lib/irrigations";

const inputClass = "mt-1 block rounded border border-gray-400 bg-white px-3 py-2";

type Props = {
  entries: IrrigationView[];
  plantingDate: string;
  today: string;
  addAction: (formData: FormData) => Promise<IrrigationErrors>;
  deleteAction: (id: string) => Promise<void>;
};

export default function IrrigationLog({
  entries,
  plantingDate,
  today,
  addAction,
  deleteAction,
}: Props) {
  const [errors, setErrors] = useState<IrrigationErrors>({});
  const [date, setDate] = useState(today);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Clear the form only when the entry was saved.
    event.preventDefault();
    const form = event.currentTarget;
    startTransition(async () => {
      const result = await addAction(new FormData(form));
      setErrors(result);
      if (Object.keys(result).length === 0) {
        form.reset();
        setDate(today);
      }
    });
  }

  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">Irrigation log</h2>
      {plantingDate > today ? (
        <p className="mt-3">You can record irrigation after planting.</p>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-3 flex flex-wrap items-start gap-4"
        >
          <label>
            Date
            <span className="flex items-center gap-3">
              <input
                name="date"
                type="date"
                min={plantingDate}
                max={today}
                defaultValue={today}
                onChange={(event) => setDate(event.target.value)}
                required
                className={inputClass}
              />
              {/* Browsers show the input in their own date format. */}
              {date && <span className="mt-1">{formatDate(date)}</span>}
            </span>
            <ErrorText message={errors.date} />
          </label>
          <label>
            Amount (mm)
            <input
              name="mm"
              type="number"
              min="0.1"
              max={MAX_IRRIGATION_MM}
              step="0.1"
              required
              className={inputClass}
            />
            <ErrorText message={errors.mm} />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="mt-7 cursor-pointer rounded bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800 disabled:opacity-60"
          >
            Add irrigation
          </button>
        </form>
      )}

      {entries.length === 0 ? (
        <p className="mt-4 text-gray-600">No irrigation recorded yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-gray-200 rounded border border-gray-300 bg-white">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex items-center justify-between gap-4 px-4 py-2"
            >
              <span>
                {formatDate(entry.date)}: {formatMm(entry.mm)}
                {entry.date < plantingDate && " (before planting, not counted)"}
              </span>
              <button
                type="button"
                disabled={pending}
                aria-label={`Delete ${formatMm(entry.mm)} on ${formatDate(entry.date)}`}
                onClick={() => startTransition(() => deleteAction(entry.id))}
                className="cursor-pointer text-red-700 underline disabled:opacity-60"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <span role="alert" className="mt-1 block text-red-700">
      {message}
    </span>
  );
}
