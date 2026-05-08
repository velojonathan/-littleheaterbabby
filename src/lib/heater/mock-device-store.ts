import { defaultStatus } from "./defaults";
import { clamp, roundTo } from "./utils";
import { sensorKeys, zoneKeys, type HeaterStatus, type RunCommandBody } from "./types";

type Listener = (status: HeaterStatus) => void;

class MockDeviceStore {
  private status: HeaterStatus = structuredClone(defaultStatus);
  private listeners = new Set<Listener>();
  private timer: NodeJS.Timeout;

  constructor() {
    this.timer = setInterval(() => {
      this.status = this.nextStatus(this.status);
      this.broadcast();
    }, 1000);
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getStatus() {
    return structuredClone(this.status);
  }

  setSetpoint(setpointF: number) {
    this.status = {
      ...this.status,
      setpointF: clamp(roundTo(setpointF, 1), 80, 220),
    };
    this.broadcast();
    return this.getStatus();
  }

  setRunning(command: RunCommandBody) {
    const running = command.running;

    this.status = {
      ...this.status,
      running,
      fault: running ? false : this.status.fault,
      faultMessage: running ? "" : this.status.faultMessage,
      manualMode: Boolean(command.manualMode),
      zones: running
        ? this.resolveZones(command)
        : zoneKeys.reduce(
            (accumulator, key) => {
              accumulator[key] = 0;
              return accumulator;
            },
            {} as HeaterStatus["zones"],
          ),
    };

    this.broadcast();
    return this.getStatus();
  }

  emergencyStop() {
    this.status = {
      ...this.status,
      running: false,
      fault: true,
      faultMessage: "Emergency stop activated. Heater outputs latched off.",
      manualMode: false,
      zones: zoneKeys.reduce(
        (accumulator, key) => {
          accumulator[key] = 0;
          return accumulator;
        },
        {} as HeaterStatus["zones"],
      ),
    };
    this.broadcast();
    return this.getStatus();
  }

  private resolveZones(command: RunCommandBody) {
    if (!command.manualMode) {
      return this.status.zones;
    }

    return zoneKeys.reduce(
      (accumulator, key) => {
        accumulator[key] = clamp(command.manualZones?.[key] ?? 0, 0, 100);
        return accumulator;
      },
      {} as HeaterStatus["zones"],
    );
  }

  private nextStatus(status: HeaterStatus): HeaterStatus {
    if (status.fault) {
      return {
        ...status,
        zones: zoneKeys.reduce(
          (accumulator, key) => {
            accumulator[key] = 0;
            return accumulator;
          },
          {} as HeaterStatus["zones"],
        ),
        sensors: this.coolSensors(status.sensors, 0.55),
      };
    }

    const baseAverage =
      (status.sensors.surfaceCenter +
        status.sensors.edge +
        status.sensors.drain +
        status.sensors.plate) /
      4;

    const zones = status.running
      ? status.manualMode
        ? zoneKeys.reduce(
            (accumulator, key) => {
              accumulator[key] = clamp(status.zones[key] ?? 0, 0, 100);
              return accumulator;
            },
            {} as HeaterStatus["zones"],
          )
        : this.autoControl(status, baseAverage)
      : zoneKeys.reduce(
          (accumulator, key) => {
            accumulator[key] = 0;
            return accumulator;
          },
          {} as HeaterStatus["zones"],
        );

    const sensors = this.stepSensors(status, zones);

    const next = {
      ...status,
      zones,
      sensors,
    };

    if (next.sensors.safety >= 168) {
      return {
        ...next,
        running: false,
        fault: true,
        faultMessage: "Safety sensor exceeded 168F. Outputs disabled.",
        manualMode: false,
        zones: zoneKeys.reduce(
          (accumulator, key) => {
            accumulator[key] = 0;
            return accumulator;
          },
          {} as HeaterStatus["zones"],
        ),
      };
    }

    return next;
  }

  private autoControl(status: HeaterStatus, averageTemperature: number) {
    const error = status.setpointF - averageTemperature;
    const base = clamp(46 + error * 4.2, 0, 100);

    return {
      zone1: clamp(base + (status.sensors.edge < status.setpointF ? 5 : -3), 0, 100),
      zone2: clamp(base + (status.sensors.surfaceCenter < status.setpointF ? 4 : -2), 0, 100),
      zone3: clamp(base + (status.sensors.drain < status.setpointF ? 3 : -4), 0, 100),
      zone4: clamp(base + (status.sensors.plate < status.setpointF ? 4 : -2), 0, 100),
    };
  }

  private stepSensors(status: HeaterStatus, zones: HeaterStatus["zones"]) {
    const zoneAverage =
      ((zones.zone1 ?? 0) +
        (zones.zone2 ?? 0) +
        (zones.zone3 ?? 0) +
        (zones.zone4 ?? 0)) /
      4;

    const cool = (value: number) => (value - 72) * 0.038;
    const jitter = () => (Math.random() - 0.5) * 0.45;

    const surfacePower = ((zones.zone1 ?? 0) + (zones.zone2 ?? 0)) / 2;
    const edgePower = ((zones.zone1 ?? 0) + (zones.zone4 ?? 0)) / 2;
    const drainPower = ((zones.zone3 ?? 0) + zoneAverage) / 2;
    const platePower = zoneAverage;

    const surfaceCenter = roundTo(
      status.sensors.surfaceCenter +
        (surfacePower / 100) * 3.6 -
        cool(status.sensors.surfaceCenter) +
        jitter(),
      1,
    );
    const edge = roundTo(
      status.sensors.edge +
        (edgePower / 100) * 3.25 -
        cool(status.sensors.edge) +
        jitter(),
      1,
    );
    const drain = roundTo(
      status.sensors.drain +
        (drainPower / 100) * 3.1 -
        cool(status.sensors.drain) +
        jitter(),
      1,
    );
    const plate = roundTo(
      status.sensors.plate +
        (platePower / 100) * 3.5 -
        cool(status.sensors.plate) +
        jitter(),
      1,
    );
    const safety = roundTo(plate + 1.2 + Math.random() * 1.2, 1);

    return {
      surfaceCenter,
      edge,
      drain,
      plate,
      safety,
    };
  }

  private coolSensors(sensors: HeaterStatus["sensors"], factor: number) {
    return sensorKeys.reduce(
      (accumulator, key) => {
        const current = sensors[key];
        accumulator[key] = roundTo(
          current - Math.max(0.4, (current - 72) * 0.035 * factor),
          1,
        );
        return accumulator;
      },
      {} as HeaterStatus["sensors"],
    );
  }

  private broadcast() {
    for (const listener of this.listeners) {
      listener(this.getStatus());
    }
  }
}

export const mockDeviceStore = new MockDeviceStore();
