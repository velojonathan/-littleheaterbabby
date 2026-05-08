"use client";

import dynamic from "next/dynamic";
import { Panel, StatusPill } from "@/components/ui/panel";
import type { TelemetrySample } from "@/lib/heater/types";

const LiveChartCanvas = dynamic(
  () => import("./live-chart-canvas").then((module) => module.LiveChartCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="h-[300px] w-full rounded-[22px] border border-white/8 bg-slate-950/70" />
    ),
  },
);

export function LiveChart({
  title,
  subtitle,
  data,
  type,
  zoneCount = 4,
}: {
  title: string;
  subtitle: string;
  data: TelemetrySample[];
  type: "temperatures" | "zones";
  zoneCount?: 2 | 3 | 4;
}) {
  return (
    <Panel className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-medium text-white">{title}</h2>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
        </div>
        <StatusPill tone={type === "temperatures" ? "warning" : "live"}>
          {type === "temperatures" ? "Thermals" : "Outputs"}
        </StatusPill>
      </div>

      <LiveChartCanvas data={data} type={type} zoneCount={zoneCount} />
    </Panel>
  );
}
