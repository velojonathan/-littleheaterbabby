import type { AppSettings, HeaterStatus, SensorKey, ZoneKey } from "./types";

export const ambientTemperatureF = 72;

export const defaultSensorLabels: Record<SensorKey, string> = {
  surfaceCenter: "Surface Center",
  edge: "Edge",
  drain: "Drain",
  plate: "Plate",
  safety: "Safety",
};

export const defaultCalibrationOffsets: Record<SensorKey, number> = {
  surfaceCenter: 0,
  edge: 0,
  drain: 0,
  plate: 0,
  safety: 0,
};

export const defaultManualZoneOutputs: Record<ZoneKey, number> = {
  zone1: 50,
  zone2: 50,
  zone3: 50,
  zone4: 50,
};

export const defaultSettings: AppSettings = {
  mode: "mock",
  deviceHost: "",
  zoneCount: 4,
  maxTemperatureLimit: 160,
  sensorLabels: defaultSensorLabels,
  calibrationOffsets: defaultCalibrationOffsets,
  pid: {
    kp: 12,
    ki: 0.7,
    kd: 2.6,
    cycleSeconds: 1.5,
  },
  manualZoneTest: {
    enabled: false,
    outputs: defaultManualZoneOutputs,
  },
};

export const defaultStatus: HeaterStatus = {
  setpointF: 145,
  running: true,
  fault: false,
  faultMessage: "",
  sensors: {
    surfaceCenter: 144.2,
    edge: 141.8,
    drain: 142.5,
    plate: 146.1,
    safety: 147,
  },
  zones: {
    zone1: 62,
    zone2: 58,
    zone3: 55,
    zone4: 60,
  },
  manualMode: false,
};
