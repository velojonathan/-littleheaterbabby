export const sensorKeys = [
  "surfaceCenter",
  "edge",
  "drain",
  "plate",
  "safety",
] as const;

export const zoneKeys = ["zone1", "zone2", "zone3", "zone4"] as const;

export type SensorKey = (typeof sensorKeys)[number];
export type ZoneKey = (typeof zoneKeys)[number];

export type HeaterStatus = {
  setpointF: number;
  running: boolean;
  fault: boolean;
  faultMessage: string;
  sensors: Record<SensorKey, number>;
  zones: Partial<Record<ZoneKey, number>>;
  manualMode?: boolean;
};

export type DeviceMode = "mock" | "remote";
export type ConnectionState = "connecting" | "live" | "polling" | "offline";
export type LiveTransport = "ws" | "rest";
export type SessionEndReason = "running" | "stopped" | "fault" | "estop";

export type TelemetrySample = HeaterStatus & {
  timestamp: string;
};

export type SessionLog = {
  id: string;
  startedAt: string;
  endedAt: string | null;
  endedReason: SessionEndReason;
  setpointF: number;
  peakTemperatureF: number;
  peakSafetyF: number;
  averageOutputPercent: number;
  sampleCount: number;
  faultMessage: string;
};

export type AppSettings = {
  mode: DeviceMode;
  deviceHost: string;
  zoneCount: 2 | 3 | 4;
  maxTemperatureLimit: number;
  sensorLabels: Record<SensorKey, string>;
  calibrationOffsets: Record<SensorKey, number>;
  pid: {
    kp: number;
    ki: number;
    kd: number;
    cycleSeconds: number;
  };
  manualZoneTest: {
    enabled: boolean;
    outputs: Record<ZoneKey, number>;
  };
};

export type RunCommandBody = {
  running: boolean;
  manualMode?: boolean;
  manualZones?: Partial<Record<ZoneKey, number>>;
};

export type StatusEnvelope = {
  type: "status";
  status: HeaterStatus;
};

export type LiveStatusMessage = {
  status: HeaterStatus;
  transport: LiveTransport;
  receivedAt: string;
};
