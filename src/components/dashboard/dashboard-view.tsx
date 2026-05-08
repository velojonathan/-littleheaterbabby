"use client";

import {
  ActivitySquare,
  Gauge,
  ShieldAlert,
  ThermometerSun,
} from "lucide-react";
import { useControlRoom } from "@/components/providers/control-room-provider";
import { ControlPanel } from "./control-panel";
import { FaultBanner } from "./fault-banner";
import { LiveChart } from "./live-chart";
import { SensorCard } from "./sensor-card";
import { ZoneCard } from "./zone-card";
import {
  averageZoneOutput,
  peakTemperature,
  temperatureGuardMessage,
  visibleZoneKeys,
} from "@/lib/heater/utils";
import { MetricValue, PageHeader, Panel, StatusPill } from "@/components/ui/panel";
import { sensorKeys } from "@/lib/heater/types";

export function DashboardView() {
  const { settings, status, connectionState, transport, history } = useControlRoom();
  const guard = temperatureGuardMessage(status, settings.maxTemperatureLimit);
  const visibleZones = visibleZoneKeys(settings.zoneCount);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview"
        title="Heater Controller Dashboard"
        description="Live thermal telemetry, heater output activity, and command paths backed by a WebSocket-first device client with REST fallback."
        actions={
          <>
            <StatusPill tone={status.running ? "live" : "neutral"}>
              <ActivitySquare className="h-3.5 w-3.5" />
              {status.running ? "Running" : "Stopped"}
            </StatusPill>
            <StatusPill
              tone={
                connectionState === "live"
                  ? "live"
                  : connectionState === "offline"
                    ? "critical"
                    : "warning"
              }
            >
              <Gauge className="h-3.5 w-3.5" />
              {transport.toUpperCase()} {connectionState}
            </StatusPill>
          </>
        }
      />

      {guard ? <FaultBanner message={guard.message} tone={guard.tone} /> : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Setpoint"
          value={status.setpointF.toFixed(1)}
          unit="F"
          subtitle="Current thermal target"
          icon={<ThermometerSun className="h-4 w-4 text-cyan-100" />}
        />
        <SummaryCard
          label="System State"
          value={status.running ? "RUN" : "STOP"}
          subtitle={status.running ? "Outputs engaged" : "Outputs idle"}
          icon={<ActivitySquare className="h-4 w-4 text-emerald-100" />}
        />
        <SummaryCard
          label="Peak Temperature"
          value={peakTemperature(status).toFixed(1)}
          unit="F"
          subtitle="Highest sensor reading"
          icon={<ShieldAlert className="h-4 w-4 text-amber-100" />}
        />
        <SummaryCard
          label="Average Output"
          value={Math.round(averageZoneOutput(status, settings.zoneCount)).toString()}
          unit="%"
          subtitle="Across visible zones"
          icon={<Gauge className="h-4 w-4 text-cyan-100" />}
        />
      </div>

      <ControlPanel />

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-medium text-white">Sensor Deck</h2>
            <p className="mt-1 text-sm text-slate-400">
              Calibrated temperatures for each PT1000 measurement point.
            </p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {sensorKeys.map((sensorKey) => (
            <SensorCard
              key={sensorKey}
              label={settings.sensorLabels[sensorKey]}
              value={status.sensors[sensorKey]}
              delta={status.sensors[sensorKey] - status.setpointF}
              danger={
                sensorKey === "safety" &&
                status.sensors[sensorKey] >= settings.maxTemperatureLimit - 1
              }
            />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-medium text-white">Heater Outputs</h2>
          <p className="mt-1 text-sm text-slate-400">
            Zone-level duty output for the active configuration.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {visibleZones.map((zoneKey) => (
            <ZoneCard
              key={zoneKey}
              label={zoneKey.toUpperCase()}
              output={status.zones[zoneKey] ?? 0}
              manualMode={status.manualMode}
            />
          ))}
        </div>
      </section>

      <div className="grid gap-4 2xl:grid-cols-2">
        <LiveChart
          title="Temperature Trends"
          subtitle="Surface, edge, drain, plate, and safety traces over the recent sample window."
          data={history}
          type="temperatures"
        />
        <LiveChart
          title="Zone Output Trends"
          subtitle="Heater output duty percentage by zone across the same live telemetry window."
          data={history}
          type="zones"
          zoneCount={settings.zoneCount}
        />
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  unit,
  subtitle,
  icon,
}: {
  label: string;
  value: string;
  unit?: string;
  subtitle: string;
  icon: React.ReactNode;
}) {
  return (
    <Panel className="space-y-4">
      <div className="flex items-start justify-between">
        <div className="rounded-2xl border border-white/10 bg-white/6 p-2.5">{icon}</div>
        <StatusPill tone="neutral">{label}</StatusPill>
      </div>
      <div className="space-y-2">
        <MetricValue value={value} unit={unit} />
        <p className="text-sm text-slate-400">{subtitle}</p>
      </div>
    </Panel>
  );
}
