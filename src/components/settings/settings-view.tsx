"use client";

import { useControlRoom } from "@/components/providers/control-room-provider";
import { PageHeader, Panel, StatusPill } from "@/components/ui/panel";
import { sensorKeys } from "@/lib/heater/types";

export function SettingsView() {
  const { settings, updateSettings } = useControlRoom();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Configuration"
        title="Device and Control Settings"
        description="Connection details, sensor naming, local calibration offsets, and tuning values persist in browser storage so the dashboard can stay local-first."
        actions={<StatusPill tone="warning">Saved locally</StatusPill>}
      />

      <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
        <Panel className="space-y-5">
          <div>
            <h2 className="text-lg font-medium text-white">Connection</h2>
            <p className="mt-1 text-sm text-slate-400">
              Use the built-in mock transport first, then point the dashboard at
              the ESP32 host when device firmware is ready.
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <ModeButton
              active={settings.mode === "mock"}
              title="Mock device"
              description="Local simulation via Next REST + /ws"
              onClick={() =>
                updateSettings((current) => ({
                  ...current,
                  mode: "mock",
                }))
              }
            />
            <ModeButton
              active={settings.mode === "remote"}
              title="Remote ESP32"
              description="Use a configured IP or hostname"
              onClick={() =>
                updateSettings((current) => ({
                  ...current,
                  mode: "remote",
                }))
              }
            />
          </div>

          <InputField
            label="Device IP or hostname"
            description="Examples: 192.168.4.1, esp32-heater.local, or http://192.168.4.1"
            value={settings.deviceHost}
            onChange={(value) =>
              updateSettings((current) => ({
                ...current,
                deviceHost: value,
              }))
            }
          />

          <div className="grid gap-4 md:grid-cols-2">
            <NumberField
              label="Zone count"
              description="Visible heater zones"
              value={settings.zoneCount}
              min={2}
              max={4}
              step={1}
              onChange={(value) =>
                updateSettings((current) => ({
                  ...current,
                  zoneCount: value as 2 | 3 | 4,
                }))
              }
            />
            <NumberField
              label="Max temperature limit"
              description="Safety warning threshold"
              value={settings.maxTemperatureLimit}
              min={100}
              max={240}
              step={1}
              onChange={(value) =>
                updateSettings((current) => ({
                  ...current,
                  maxTemperatureLimit: value,
                }))
              }
            />
          </div>
        </Panel>

        <Panel className="space-y-5">
          <div>
            <h2 className="text-lg font-medium text-white">PID Parameters</h2>
            <p className="mt-1 text-sm text-slate-400">
              Stored locally for commissioning and operator reference while the mock
              layer is in place.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <NumberField
              label="Kp"
              description="Proportional gain"
              value={settings.pid.kp}
              min={0}
              max={100}
              step={0.1}
              onChange={(value) =>
                updateSettings((current) => ({
                  ...current,
                  pid: {
                    ...current.pid,
                    kp: value,
                  },
                }))
              }
            />
            <NumberField
              label="Ki"
              description="Integral gain"
              value={settings.pid.ki}
              min={0}
              max={20}
              step={0.1}
              onChange={(value) =>
                updateSettings((current) => ({
                  ...current,
                  pid: {
                    ...current.pid,
                    ki: value,
                  },
                }))
              }
            />
            <NumberField
              label="Kd"
              description="Derivative gain"
              value={settings.pid.kd}
              min={0}
              max={20}
              step={0.1}
              onChange={(value) =>
                updateSettings((current) => ({
                  ...current,
                  pid: {
                    ...current.pid,
                    kd: value,
                  },
                }))
              }
            />
            <NumberField
              label="Cycle time"
              description="Control period in seconds"
              value={settings.pid.cycleSeconds}
              min={0.25}
              max={10}
              step={0.25}
              onChange={(value) =>
                updateSettings((current) => ({
                  ...current,
                  pid: {
                    ...current.pid,
                    cycleSeconds: value,
                  },
                }))
              }
            />
          </div>
        </Panel>
      </div>

      <Panel className="space-y-5">
        <div>
          <h2 className="text-lg font-medium text-white">Sensor Labels</h2>
          <p className="mt-1 text-sm text-slate-400">
            Rename probes and apply display-side calibration offsets while the mock
            transport remains active.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {sensorKeys.map((sensorKey) => (
            <div
              key={sensorKey}
              className="space-y-4 rounded-[24px] border border-white/8 bg-white/4 p-4"
            >
              <InputField
                label={sensorKey}
                value={settings.sensorLabels[sensorKey]}
                onChange={(value) =>
                  updateSettings((current) => ({
                    ...current,
                    sensorLabels: {
                      ...current.sensorLabels,
                      [sensorKey]: value,
                    },
                  }))
                }
              />
              <NumberField
                label="Calibration offset"
                description="Applied to live display values"
                value={settings.calibrationOffsets[sensorKey]}
                min={-25}
                max={25}
                step={0.1}
                onChange={(value) =>
                  updateSettings((current) => ({
                    ...current,
                    calibrationOffsets: {
                      ...current.calibrationOffsets,
                      [sensorKey]: value,
                    },
                  }))
                }
              />
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function ModeButton({
  active,
  title,
  description,
  onClick,
}: {
  active: boolean;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-[24px] border p-4 text-left transition ${
        active
          ? "border-cyan-300/30 bg-cyan-400/12"
          : "border-white/8 bg-white/4 hover:border-white/14 hover:bg-white/6"
      }`}
    >
      <p className="text-sm font-medium text-white">{title}</p>
      <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
    </button>
  );
}

function InputField({
  label,
  value,
  description,
  onChange,
}: {
  label: string;
  value: string;
  description?: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-xs uppercase tracking-[0.22em] text-slate-500">
        {label}
      </span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none focus:border-cyan-300/40"
      />
      {description ? <p className="text-sm text-slate-500">{description}</p> : null}
    </label>
  );
}

function NumberField({
  label,
  value,
  description,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  description?: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-xs uppercase tracking-[0.22em] text-slate-500">
        {label}
      </span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none focus:border-cyan-300/40"
      />
      {description ? <p className="text-sm text-slate-500">{description}</p> : null}
    </label>
  );
}
