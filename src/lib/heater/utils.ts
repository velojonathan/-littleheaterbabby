import { ambientTemperatureF, defaultSettings } from "./defaults";
import {
  sensorKeys,
  type AppSettings,
  type HeaterStatus,
  type SensorKey,
  type SessionLog,
  type TelemetrySample,
  type ZoneKey,
  zoneKeys,
} from "./types";

export const settingsStorageKey = "heater-dashboard-settings-v1";
export const sessionStorageKey = "heater-dashboard-sessions-v1";

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function roundTo(value: number, precision = 1) {
  const multiplier = 10 ** precision;
  return Math.round(value * multiplier) / multiplier;
}

export function formatDateTime(input: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(input));
}

export function formatDuration(startedAt: string, endedAt: string | null) {
  const end = endedAt ? new Date(endedAt).getTime() : Date.now();
  const start = new Date(startedAt).getTime();
  const totalSeconds = Math.max(0, Math.round((end - start) / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds.toString().padStart(2, "0")}s`;
}

export function average(values: number[]) {
  if (!values.length) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function peakTemperature(status: HeaterStatus) {
  return Math.max(...sensorKeys.map((key) => status.sensors[key]));
}

export function averageZoneOutput(status: HeaterStatus, zoneCount = 4) {
  const values = zoneKeys
    .slice(0, zoneCount)
    .map((key) => status.zones[key] ?? 0);

  return average(values);
}

export function visibleZoneKeys(zoneCount: AppSettings["zoneCount"]) {
  return zoneKeys.slice(0, zoneCount);
}

export function applyCalibration(
  status: HeaterStatus,
  offsets: AppSettings["calibrationOffsets"],
): HeaterStatus {
  const sensors = sensorKeys.reduce(
    (accumulator, key) => {
      accumulator[key] = roundTo(status.sensors[key] + offsets[key], 1);
      return accumulator;
    },
    {} as Record<SensorKey, number>,
  );

  return {
    ...status,
    sensors,
  };
}

export function createSample(status: HeaterStatus): TelemetrySample {
  return {
    ...status,
    timestamp: new Date().toISOString(),
  };
}

export function loadStoredSettings() {
  if (typeof window === "undefined") {
    return defaultSettings;
  }

  try {
    const raw = window.localStorage.getItem(settingsStorageKey);
    if (!raw) {
      return defaultSettings;
    }

    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...defaultSettings,
      ...parsed,
      sensorLabels: {
        ...defaultSettings.sensorLabels,
        ...parsed.sensorLabels,
      },
      calibrationOffsets: {
        ...defaultSettings.calibrationOffsets,
        ...parsed.calibrationOffsets,
      },
      pid: {
        ...defaultSettings.pid,
        ...parsed.pid,
      },
      manualZoneTest: {
        ...defaultSettings.manualZoneTest,
        ...parsed.manualZoneTest,
        outputs: {
          ...defaultSettings.manualZoneTest.outputs,
          ...parsed.manualZoneTest?.outputs,
        },
      },
    };
  } catch {
    return defaultSettings;
  }
}

export function saveStoredSettings(settings: AppSettings) {
  window.localStorage.setItem(settingsStorageKey, JSON.stringify(settings));
}

export function loadStoredSessions() {
  if (typeof window === "undefined") {
    return [] as SessionLog[];
  }

  try {
    const raw = window.localStorage.getItem(sessionStorageKey);
    return raw ? (JSON.parse(raw) as SessionLog[]) : [];
  } catch {
    return [] as SessionLog[];
  }
}

export function saveStoredSessions(sessions: SessionLog[]) {
  window.localStorage.setItem(sessionStorageKey, JSON.stringify(sessions));
}

export function normalizeDeviceBaseUrl(mode: AppSettings["mode"], host: string) {
  if (typeof window === "undefined") {
    return "";
  }

  if (mode === "mock" || !host.trim()) {
    return window.location.origin;
  }

  const trimmed = host.trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  return `http://${trimmed}`;
}

export function toWebSocketUrl(baseUrl: string) {
  const url = new URL("/ws", baseUrl);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  return url.toString();
}

export function temperatureGuardMessage(
  status: HeaterStatus,
  maxTemperatureLimit: number,
) {
  const peak = peakTemperature(status);

  if (status.fault) {
    return {
      tone: "critical" as const,
      message: status.faultMessage || "A heater fault is active.",
    };
  }

  if (peak >= maxTemperatureLimit) {
    return {
      tone: "critical" as const,
      message: `Maximum temperature limit exceeded: ${roundTo(peak, 1)}F / ${maxTemperatureLimit}F`,
    };
  }

  if (peak >= maxTemperatureLimit - 4) {
    return {
      tone: "warning" as const,
      message: `Operating near the safety limit: ${roundTo(peak, 1)}F / ${maxTemperatureLimit}F`,
    };
  }

  return null;
}

export function buildCsv(sessions: SessionLog[]) {
  const headers = [
    "sessionId",
    "startedAt",
    "endedAt",
    "endedReason",
    "setpointF",
    "peakTemperatureF",
    "peakSafetyF",
    "averageOutputPercent",
    "sampleCount",
    "faultMessage",
  ];

  const rows = sessions.map((session) =>
    [
      session.id,
      session.startedAt,
      session.endedAt ?? "",
      session.endedReason,
      session.setpointF,
      session.peakTemperatureF,
      session.peakSafetyF,
      session.averageOutputPercent,
      session.sampleCount,
      session.faultMessage,
    ]
      .map((value) => `"${String(value).replaceAll('"', '""')}"`)
      .join(","),
  );

  return [headers.join(","), ...rows].join("\n");
}

export function downloadFile(
  filename: string,
  content: string,
  mimeType: string,
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function createSessionId() {
  return `session-${Math.random().toString(36).slice(2, 10)}`;
}

export function createBlankZones() {
  return zoneKeys.reduce(
    (accumulator, key) => {
      accumulator[key] = 0;
      return accumulator;
    },
    {} as Record<ZoneKey, number>,
  );
}

export function coolingStep(currentF: number) {
  return (currentF - ambientTemperatureF) * 0.035;
}
