"use client";

import { Download, FolderArchive } from "lucide-react";
import { useControlRoom } from "@/components/providers/control-room-provider";
import {
  buildCsv,
  downloadFile,
  formatDateTime,
  formatDuration,
} from "@/lib/heater/utils";
import {
  MetricValue,
  PageHeader,
  Panel,
  PrimaryButton,
  SecondaryButton,
  StatusPill,
} from "@/components/ui/panel";

export function LogsView() {
  const { sessions } = useControlRoom();
  const latest = sessions[0];
  const peakOverall = Math.max(0, ...sessions.map((session) => session.peakTemperatureF));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="History"
        title="Session Logs"
        description="Completed run summaries captured locally from live telemetry. Export CSV for spreadsheets or JSON for commissioning archives."
        actions={
          <>
            <PrimaryButton
              onClick={() =>
                downloadFile("heater-sessions.csv", buildCsv(sessions), "text/csv")
              }
              disabled={!sessions.length}
            >
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </PrimaryButton>
            <SecondaryButton
              onClick={() =>
                downloadFile(
                  "heater-sessions.json",
                  JSON.stringify(sessions, null, 2),
                  "application/json",
                )
              }
              disabled={!sessions.length}
            >
              <FolderArchive className="mr-2 h-4 w-4" />
              Export JSON
            </SecondaryButton>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          label="Captured Sessions"
          value={sessions.length.toString()}
          subtitle="Stored in browser local storage"
        />
        <StatCard
          label="Peak Recorded"
          value={peakOverall.toFixed(1)}
          unit="F"
          subtitle="Across all completed sessions"
        />
        <StatCard
          label="Latest Completion"
          value={latest ? formatDateTime(latest.endedAt ?? latest.startedAt) : "None"}
          subtitle={latest ? latest.endedReason.toUpperCase() : "No completed sessions yet"}
        />
      </div>

      <Panel className="overflow-hidden p-0">
        <div className="border-b border-white/8 px-5 py-4">
          <h2 className="text-lg font-medium text-white">Session History</h2>
          <p className="mt-1 text-sm text-slate-400">
            One entry is created for each completed run when the heater stops, faults,
            or is emergency-stopped.
          </p>
        </div>

        {sessions.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-white/4 text-xs uppercase tracking-[0.22em] text-slate-500">
                <tr>
                  <th className="px-5 py-3">Session</th>
                  <th className="px-5 py-3">Window</th>
                  <th className="px-5 py-3">Reason</th>
                  <th className="px-5 py-3">Setpoint</th>
                  <th className="px-5 py-3">Peak</th>
                  <th className="px-5 py-3">Avg Output</th>
                  <th className="px-5 py-3">Samples</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((session) => (
                  <tr key={session.id} className="border-t border-white/6">
                    <td className="px-5 py-4">
                      <div className="space-y-1">
                        <p className="font-medium text-white">{session.id}</p>
                        {session.faultMessage ? (
                          <p className="max-w-xs text-xs text-slate-500">
                            {session.faultMessage}
                          </p>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-300">
                      <p>{formatDateTime(session.startedAt)}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDuration(session.startedAt, session.endedAt)}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <StatusPill
                        tone={
                          session.endedReason === "fault" || session.endedReason === "estop"
                            ? "critical"
                            : "neutral"
                        }
                      >
                        {session.endedReason}
                      </StatusPill>
                    </td>
                    <td className="px-5 py-4 text-slate-300">{session.setpointF}F</td>
                    <td className="px-5 py-4 text-slate-300">
                      {session.peakTemperatureF.toFixed(1)}F
                    </td>
                    <td className="px-5 py-4 text-slate-300">
                      {session.averageOutputPercent}%
                    </td>
                    <td className="px-5 py-4 text-slate-500">{session.sampleCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-slate-400">
              Start and stop the heater to build a local session history.
            </p>
          </div>
        )}
      </Panel>
    </div>
  );
}

function StatCard({
  label,
  value,
  subtitle,
  unit,
}: {
  label: string;
  value: string;
  subtitle: string;
  unit?: string;
}) {
  return (
    <Panel className="space-y-3">
      <p className="text-xs uppercase tracking-[0.22em] text-slate-500">{label}</p>
      <MetricValue value={value} unit={unit} />
      <p className="text-sm text-slate-400">{subtitle}</p>
    </Panel>
  );
}
