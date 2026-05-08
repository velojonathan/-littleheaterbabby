"use client";

import { Flame } from "lucide-react";
import { Meter, Panel, StatusPill } from "@/components/ui/panel";

export function ZoneCard({
  label,
  output,
  manualMode,
}: {
  label: string;
  output: number;
  manualMode?: boolean;
}) {
  return (
    <Panel className="space-y-4">
      <div className="flex items-start justify-between">
        <div className="rounded-2xl border border-white/10 bg-white/6 p-2.5">
          <Flame className="h-4 w-4 text-amber-200" />
        </div>
        <StatusPill tone={manualMode ? "warning" : output > 0 ? "live" : "neutral"}>
          {manualMode ? "Manual" : output > 0 ? "Active" : "Idle"}
        </StatusPill>
      </div>
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{label}</p>
        <p className="text-3xl font-semibold tracking-tight text-white">
          {Math.round(output)}
          <span className="ml-1 text-sm font-medium text-slate-500">%</span>
        </p>
      </div>
      <Meter value={output} label="Output" />
    </Panel>
  );
}
