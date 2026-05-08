"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { visibleZoneKeys } from "@/lib/heater/utils";
import type { TelemetrySample, ZoneKey } from "@/lib/heater/types";

const temperatureSeries = [
  { key: "surfaceCenter", label: "Surface", color: "#67e8f9" },
  { key: "edge", label: "Edge", color: "#f59e0b" },
  { key: "drain", label: "Drain", color: "#34d399" },
  { key: "plate", label: "Plate", color: "#f472b6" },
  { key: "safety", label: "Safety", color: "#fb7185" },
] as const;

const zoneSeries = [
  { key: "zone1", label: "Zone 1", color: "#38bdf8" },
  { key: "zone2", label: "Zone 2", color: "#60a5fa" },
  { key: "zone3", label: "Zone 3", color: "#f59e0b" },
  { key: "zone4", label: "Zone 4", color: "#fb7185" },
] as const;

export function LiveChartCanvas({
  data,
  type,
  zoneCount,
}: {
  data: TelemetrySample[];
  type: "temperatures" | "zones";
  zoneCount: 2 | 3 | 4;
}) {
  const chartData = data.map((sample) => ({
    timestamp: new Date(sample.timestamp).toLocaleTimeString([], {
      minute: "2-digit",
      second: "2-digit",
    }),
    ...sample.sensors,
    ...sample.zones,
  }));

  const series =
    type === "temperatures"
      ? temperatureSeries
      : zoneSeries.filter(({ key }) =>
          visibleZoneKeys(zoneCount).includes(key as ZoneKey),
        );

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer>
        <LineChart data={chartData}>
          <CartesianGrid stroke="rgba(148,163,184,0.12)" vertical={false} />
          <XAxis
            dataKey="timestamp"
            tick={{ fill: "#64748b", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#64748b", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "rgba(2, 6, 23, 0.92)",
              borderColor: "rgba(255,255,255,0.08)",
              borderRadius: "18px",
              color: "#e2e8f0",
            }}
            labelStyle={{ color: "#94a3b8" }}
          />
          {series.map((item) => (
            <Line
              key={item.key}
              type="monotone"
              dataKey={item.key}
              stroke={item.color}
              strokeWidth={2.4}
              dot={false}
              isAnimationActive={false}
              name={item.label}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
