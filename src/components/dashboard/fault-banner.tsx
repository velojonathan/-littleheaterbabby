"use client";

import { AlertTriangle } from "lucide-react";
import { Panel, StatusPill } from "@/components/ui/panel";

export function FaultBanner({
  message,
  tone,
}: {
  message: string;
  tone: "warning" | "critical";
}) {
  return (
    <Panel
      className={
        tone === "critical"
          ? "border-rose-400/25 bg-rose-400/12"
          : "border-amber-400/25 bg-amber-400/10"
      }
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/8 p-2.5">
            <AlertTriangle
              className={
                tone === "critical"
                  ? "h-5 w-5 text-rose-200"
                  : "h-5 w-5 text-amber-100"
              }
            />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium text-white">
              {tone === "critical" ? "Active safety condition" : "Thermal warning"}
            </p>
            <p className="text-sm leading-6 text-slate-200">{message}</p>
          </div>
        </div>
        <StatusPill tone={tone}>
          {tone === "critical" ? "Fault latched" : "Limit approach"}
        </StatusPill>
      </div>
    </Panel>
  );
}
