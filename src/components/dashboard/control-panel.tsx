"use client";

import { useRef } from "react";
import { AlertOctagon, Play, SlidersHorizontal, Square } from "lucide-react";
import { useControlRoom } from "@/components/providers/control-room-provider";
import {
  Panel,
  PrimaryButton,
  SecondaryButton,
  StatusPill,
} from "@/components/ui/panel";
import { visibleZoneKeys } from "@/lib/heater/utils";
import type { ZoneKey } from "@/lib/heater/types";

export function ControlPanel() {
  const { settings, status, updateSettings, busyAction, commandError, actions } =
    useControlRoom();
  const setpointInputRef = useRef<HTMLInputElement | null>(null);

  const busy = busyAction !== null;
  const visibleZones = visibleZoneKeys(settings.zoneCount);

  return (
    <Panel className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-medium text-white">Command Panel</h2>
          <p className="mt-1 text-sm text-slate-400">
            Set the thermal target, run state, and optional manual zone drive.
          </p>
        </div>
        <StatusPill tone={status.running ? "live" : "neutral"}>
          {status.running ? "Closed-loop run" : "Stopped"}
        </StatusPill>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4 rounded-[24px] border border-white/8 bg-white/4 p-4">
          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-[0.22em] text-slate-500">
              Target setpoint
            </span>
            <div className="flex gap-3">
              <input
                key={status.setpointF}
                ref={setpointInputRef}
                type="number"
                min={80}
                max={220}
                step={0.5}
                defaultValue={status.setpointF}
                className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-base text-white outline-none ring-0 placeholder:text-slate-600 focus:border-cyan-300/40"
              />
              <PrimaryButton
                disabled={busy}
                onClick={async () => {
                  await actions.setSetpoint(
                    Number(setpointInputRef.current?.value ?? status.setpointF),
                  );
                }}
              >
                Apply
              </PrimaryButton>
            </div>
          </label>

          <div className="grid gap-3 md:grid-cols-3">
            <PrimaryButton disabled={busy} onClick={() => void actions.start()}>
              <Play className="mr-2 h-4 w-4" />
              Start
            </PrimaryButton>
            <SecondaryButton disabled={busy} onClick={() => void actions.stop()}>
              <Square className="mr-2 h-4 w-4" />
              Stop
            </SecondaryButton>
            <button
              disabled={busy}
              onClick={() => void actions.emergencyStop()}
              className="inline-flex items-center justify-center rounded-2xl border border-rose-400/35 bg-rose-400/14 px-4 py-2.5 text-sm font-medium text-rose-100 transition hover:border-rose-300/60 hover:bg-rose-300/18 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <AlertOctagon className="mr-2 h-4 w-4" />
              Emergency Stop
            </button>
          </div>

          {commandError ? (
            <p className="rounded-2xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
              {commandError}
            </p>
          ) : null}
        </div>

        <div className="space-y-4 rounded-[24px] border border-white/8 bg-white/4 p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-white">
                <SlidersHorizontal className="h-4 w-4 text-cyan-200" />
                <h3 className="text-sm font-medium">Manual zone test mode</h3>
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                When enabled, the Start command sends direct zone outputs instead of
                the closed-loop profile.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                updateSettings((current) => ({
                  ...current,
                  manualZoneTest: {
                    ...current.manualZoneTest,
                    enabled: !current.manualZoneTest.enabled,
                  },
                }))
              }
              className={`relative inline-flex h-7 w-12 rounded-full border transition ${
                settings.manualZoneTest.enabled
                  ? "border-amber-300/40 bg-amber-400/18"
                  : "border-white/10 bg-white/6"
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${
                  settings.manualZoneTest.enabled ? "left-6" : "left-0.5"
                }`}
              />
            </button>
          </div>

          <div className="grid gap-3">
            {visibleZones.map((zoneKey) => (
              <ZoneSlider
                key={zoneKey}
                zoneKey={zoneKey}
                value={settings.manualZoneTest.outputs[zoneKey]}
                disabled={!settings.manualZoneTest.enabled}
                onChange={(value) =>
                  updateSettings((current) => ({
                    ...current,
                    manualZoneTest: {
                      ...current.manualZoneTest,
                      outputs: {
                        ...current.manualZoneTest.outputs,
                        [zoneKey]: value,
                      },
                    },
                  }))
                }
              />
            ))}
          </div>
        </div>
      </div>
    </Panel>
  );
}

function ZoneSlider({
  zoneKey,
  value,
  disabled,
  onChange,
}: {
  zoneKey: ZoneKey;
  value: number;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <label className="space-y-2 rounded-2xl border border-white/8 bg-slate-950/70 px-4 py-3">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium capitalize text-slate-200">{zoneKey}</span>
        <span className="font-mono text-slate-500">{Math.round(value)}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-2 w-full accent-cyan-300 disabled:opacity-40"
      />
    </label>
  );
}
