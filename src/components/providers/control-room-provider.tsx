"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type SetStateAction,
} from "react";
import { defaultStatus } from "@/lib/heater/defaults";
import { DeviceClient } from "@/lib/heater/device-client";
import {
  applyCalibration,
  averageZoneOutput,
  createSample,
  createSessionId,
  loadStoredSessions,
  loadStoredSettings,
  peakTemperature,
  saveStoredSessions,
  saveStoredSettings,
  visibleZoneKeys,
} from "@/lib/heater/utils";
import type {
  AppSettings,
  ConnectionState,
  HeaterStatus,
  LiveStatusMessage,
  LiveTransport,
  SessionEndReason,
  SessionLog,
  TelemetrySample,
} from "@/lib/heater/types";

type BusyAction = "setpoint" | "start" | "stop" | "estop" | null;

type ActiveSession = {
  id: string;
  startedAt: string;
  setpointF: number;
  peakTemperatureF: number;
  peakSafetyF: number;
  totalOutputPercent: number;
  sampleCount: number;
};

type ControlRoomContextValue = {
  settings: AppSettings;
  updateSettings: (updater: SetStateAction<AppSettings>) => void;
  status: HeaterStatus;
  rawStatus: HeaterStatus;
  history: TelemetrySample[];
  sessions: SessionLog[];
  connectionState: ConnectionState;
  transport: LiveTransport;
  lastUpdatedAt: string;
  busyAction: BusyAction;
  commandError: string | null;
  actions: {
    setSetpoint: (setpointF: number) => Promise<void>;
    start: () => Promise<void>;
    stop: () => Promise<void>;
    emergencyStop: () => Promise<void>;
  };
};

const ControlRoomContext = createContext<ControlRoomContextValue | null>(null);

export function ControlRoomProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(() => loadStoredSettings());
  const [rawStatus, setRawStatus] = useState<HeaterStatus>(defaultStatus);
  const [history, setHistory] = useState<TelemetrySample[]>(() => [
    createSample(defaultStatus),
  ]);
  const [sessions, setSessions] = useState<SessionLog[]>(() => loadStoredSessions());
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("connecting");
  const [transport, setTransport] = useState<LiveTransport>("rest");
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string>(
    new Date().toISOString(),
  );
  const [busyAction, setBusyAction] = useState<BusyAction>(null);
  const [commandError, setCommandError] = useState<string | null>(null);
  const activeSessionRef = useRef<ActiveSession | null>(null);
  const previousStatusRef = useRef<HeaterStatus | null>(null);
  const clientRef = useRef<DeviceClient | null>(null);
  const settingsRef = useRef(settings);
  const handleStatusMessageRef = useRef<(message: LiveStatusMessage) => void>(
    () => undefined,
  );

  useEffect(() => {
    saveStoredSettings(settings);
  }, [settings]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    saveStoredSessions(sessions);
  }, [sessions]);

  function startSession(status: HeaterStatus, receivedAt: string) {
    activeSessionRef.current = {
      id: createSessionId(),
      startedAt: receivedAt,
      setpointF: status.setpointF,
      peakTemperatureF: peakTemperature(status),
      peakSafetyF: status.sensors.safety,
      totalOutputPercent: averageZoneOutput(status, settingsRef.current.zoneCount),
      sampleCount: 1,
    };
  }

  function appendSessionSample(status: HeaterStatus) {
    const activeSession = activeSessionRef.current;

    if (!activeSession) {
      return;
    }

    activeSession.peakTemperatureF = Math.max(
      activeSession.peakTemperatureF,
      peakTemperature(status),
    );
    activeSession.peakSafetyF = Math.max(
      activeSession.peakSafetyF,
      status.sensors.safety,
    );
    activeSession.totalOutputPercent += averageZoneOutput(
      status,
      settingsRef.current.zoneCount,
    );
    activeSession.sampleCount += 1;
  }

  function finalizeSession(
    status: HeaterStatus,
    receivedAt: string,
    endedReason: SessionEndReason,
  ) {
    const activeSession = activeSessionRef.current;

    if (!activeSession) {
      return;
    }

    setSessions((current) => [
      {
        id: activeSession.id,
        startedAt: activeSession.startedAt,
        endedAt: receivedAt,
        endedReason,
        setpointF: activeSession.setpointF,
        peakTemperatureF: activeSession.peakTemperatureF,
        peakSafetyF: activeSession.peakSafetyF,
        averageOutputPercent: Math.round(
          activeSession.totalOutputPercent / activeSession.sampleCount,
        ),
        sampleCount: activeSession.sampleCount,
        faultMessage: status.faultMessage,
      },
      ...current,
    ].slice(0, 60));

    activeSessionRef.current = null;
  }

  function handleStatusMessage(message: LiveStatusMessage) {
    const { status, transport, receivedAt } = message;
    const previousStatus = previousStatusRef.current;

    setRawStatus(status);
    setTransport(transport);
    setLastUpdatedAt(receivedAt);
    setHistory((current) => [...current.slice(-179), createSample(status)]);

    if (!activeSessionRef.current && status.running) {
      startSession(status, receivedAt);
    } else if (activeSessionRef.current) {
      appendSessionSample(status);
    }

    if (activeSessionRef.current && previousStatus?.running && !status.running) {
      const endedReason: SessionEndReason = status.fault
        ? status.faultMessage.toLowerCase().includes("emergency")
          ? "estop"
          : "fault"
        : "stopped";
      finalizeSession(status, receivedAt, endedReason);
    }

    previousStatusRef.current = status;
  }

  useEffect(() => {
    handleStatusMessageRef.current = handleStatusMessage;
  });

  useEffect(() => {
    const client = new DeviceClient({
      mode: settings.mode,
      deviceHost: settings.deviceHost,
    });
    clientRef.current = client;

    const unsubscribe = client.subscribe({
      onStatus: (message) => handleStatusMessageRef.current(message),
      onConnectionChange: setConnectionState,
    });

    return () => {
      unsubscribe();

      if (clientRef.current === client) {
        clientRef.current = null;
      }
    };
  }, [settings.mode, settings.deviceHost]);

  async function runCommand(
    action: Exclude<BusyAction, null>,
    command: (client: DeviceClient) => Promise<HeaterStatus>,
  ) {
    setBusyAction(action);
    setCommandError(null);

    try {
      const client =
        clientRef.current ??
        new DeviceClient({
          mode: settings.mode,
          deviceHost: settings.deviceHost,
        });
      clientRef.current = client;

      const status = await command(client);
      handleStatusMessage({
        status,
        transport: "rest",
        receivedAt: new Date().toISOString(),
      });
    } catch (error) {
      setCommandError(
        error instanceof Error ? error.message : "The command did not complete.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  const status = applyCalibration(rawStatus, settings.calibrationOffsets);

  return (
    <ControlRoomContext.Provider
      value={{
        settings,
        updateSettings: setSettings,
        rawStatus,
        status,
        history: history.map((sample) => ({
          ...sample,
          sensors: applyCalibration(sample, settings.calibrationOffsets).sensors,
        })),
        sessions,
        connectionState,
        transport,
        lastUpdatedAt,
        busyAction,
        commandError,
        actions: {
          setSetpoint: async (setpointF: number) => {
            await runCommand("setpoint", (client) => client.setSetpoint(setpointF));
          },
          start: async () => {
            const manualZones = visibleZoneKeys(settings.zoneCount).reduce(
              (accumulator, key) => {
                accumulator[key] = settings.manualZoneTest.outputs[key];
                return accumulator;
              },
              {} as AppSettings["manualZoneTest"]["outputs"],
            );

            await runCommand("start", (client) =>
              client.setRunning({
                running: true,
                manualMode: settings.manualZoneTest.enabled,
                manualZones,
              }),
            );
          },
          stop: async () => {
            await runCommand("stop", (client) =>
              client.setRunning({
                running: false,
              }),
            );
          },
          emergencyStop: async () => {
            await runCommand("estop", (client) => client.emergencyStop());
          },
        },
      }}
    >
      {children}
    </ControlRoomContext.Provider>
  );
}

export function useControlRoom() {
  const context = useContext(ControlRoomContext);

  if (!context) {
    throw new Error("useControlRoom must be used inside ControlRoomProvider");
  }

  return context;
}
