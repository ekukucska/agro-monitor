"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toText } from "@/lib/dates";
import { formatDate } from "@/lib/format";

const GREEN = "#15803d";
const DAY_MS = 24 * 60 * 60 * 1000;

const showDate = (time: number) => formatDate(toText(new Date(time)));

export default function NdviChart({
  readings,
}: {
  readings: { date: string; ndviMean: number }[];
}) {
  // Real times on the axis keep the gaps between images at their true length.
  const data = readings.map((reading) => ({
    time: Date.parse(reading.date),
    ndvi: reading.ndviMean,
  }));

  return (
    <LineChart
      responsive
      data={data}
      style={{ width: "100%", height: 260 }}
      margin={{ top: 10, right: 20, bottom: 5, left: 0 }}
    >
      <CartesianGrid vertical={false} stroke="#e5e7eb" />
      <XAxis
        dataKey="time"
        type="number"
        scale="time"
        domain={[`dataMin - ${DAY_MS}`, `dataMax + ${DAY_MS}`]}
        ticks={data.map((point) => point.time)}
        tickFormatter={showDate}
        minTickGap={16}
        stroke="#9ca3af"
        tick={{ fill: "#4b5563", fontSize: 12 }}
      />
      <YAxis
        domain={[0, 1]}
        ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
        width={36}
        axisLine={false}
        tickLine={false}
        tick={{ fill: "#4b5563", fontSize: 12 }}
      />
      <Tooltip
        labelFormatter={(label) => showDate(Number(label))}
        formatter={(value) => Number(value).toFixed(2)}
        itemStyle={{ color: "#111827" }}
      />
      <Line
        dataKey="ndvi"
        name="Plant health index (NDVI)"
        type="linear"
        stroke={GREEN}
        strokeWidth={2}
        dot={{ r: 4, fill: GREEN, stroke: "#ffffff", strokeWidth: 2 }}
        activeDot={{ r: 6 }}
        isAnimationActive={false}
      />
    </LineChart>
  );
}
