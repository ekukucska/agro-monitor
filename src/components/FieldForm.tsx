"use client";

import {
  startTransition,
  useActionState,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import FieldMap from "@/components/FieldMap";
import { crops, soils } from "@/lib/crops";
import type { FieldErrors } from "@/lib/field-input";
import type { FieldView } from "@/lib/fields";
import { formatCoordinates, parseCoordinates } from "@/lib/geometry";

const inputClass =
  "mt-1 w-full rounded border border-gray-400 bg-white px-3 py-2";

type Props = {
  action: (previous: FieldErrors, formData: FormData) => Promise<FieldErrors>;
  field?: FieldView;
};

export default function FieldForm({ action, field }: Props) {
  const [errors, formAction, pending] = useActionState(action, {});

  // The coordinates text is the only copy of the outline. Drawing rewrites the
  // text, and the map always shows the polygon read from the text.
  const [coordinates, setCoordinates] = useState(
    field ? formatCoordinates(field.geometry) : "",
  );
  const parsed = useMemo(() => parseCoordinates(coordinates), [coordinates]);
  const coordinatesError =
    (coordinates.trim() && parsed.error) || errors.coordinates;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Calling the action ourselves stops React from clearing the form when
    // the server returns errors.
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          Name
          <input
            name="name"
            defaultValue={field?.name}
            maxLength={100}
            required
            className={inputClass}
          />
          <ErrorText message={errors.name} />
        </label>
        <label className="block">
          Planting date
          <input
            name="plantingDate"
            type="date"
            defaultValue={field?.plantingDate}
            required
            className={inputClass}
          />
          <ErrorText message={errors.plantingDate} />
        </label>
        <label className="block">
          Crop
          <Select name="crop" options={crops} defaultValue={field?.crop} />
          <ErrorText message={errors.crop} />
        </label>
        <label className="block">
          Soil type
          <Select name="soil" options={soils} defaultValue={field?.soil} />
          <ErrorText message={errors.soil} />
        </label>
      </div>

      <div>
        <p className="mb-2">
          Draw the field with the polygon button on the map, or type its corners
          below.
        </p>
        <FieldMap polygon={parsed.polygon} onChange={setCoordinates} />
      </div>

      <label className="block">
        Coordinates (one corner per line: latitude, longitude)
        <textarea
          name="coordinates"
          value={coordinates}
          onChange={(event) => setCoordinates(event.target.value)}
          rows={6}
          required
          placeholder={"45.7489, 21.2087"}
          className={`${inputClass} font-mono`}
        />
        <ErrorText message={coordinatesError} />
      </label>
      <p className="text-sm text-gray-600">
        The area is calculated when you save. A field must have between 0.5 and
        200 hectares (ha).
      </p>

      <button
        type="submit"
        disabled={pending}
        className="cursor-pointer rounded bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800 disabled:opacity-60"
      >
        Save field
      </button>
    </form>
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

function Select({
  name,
  options,
  defaultValue = "",
}: {
  name: string;
  options: Record<string, string>;
  defaultValue?: string;
}) {
  return (
    <select
      name={name}
      defaultValue={defaultValue}
      required
      className={inputClass}
    >
      <option value="" disabled>
        Choose…
      </option>
      {Object.entries(options).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
