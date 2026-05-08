"use client";

import { Thermometer } from "lucide-react";
import { MetricValue, Panel, StatusPill } from "@/components/ui/panel";

export function SensorCard({
  label,
  value,
  delta,
  danger,
}: {
  label: string;
  value: number;
  delta: number;
  danger?: boolean;
}) {
  return (
    <Panel className="space-y-4">
      <div className="flex items-start justify-between">
        <div className="rounded-2xl border border-white/10 bg-white/6 p-2.5">
          <Thermometer className="h-4 w-4 text-cyan-200" />
        </div>
        <StatusPill tone={danger ? "critical" : Math.abs(delta) > 4 ? "warning" : "neutral"}>
          {delta >= 0 ? "+" : ""}
          {delta.toFixed(1)}F
        </StatusPill>
      </div>
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{label}</p>
        <MetricValue value={value.toFixed(1)} unit="F" />
      </div>
    </Panel>
  );
}
