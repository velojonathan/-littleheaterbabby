"use client";

import {
  normalizeDeviceBaseUrl,
  toWebSocketUrl,
} from "./utils";
import type {
  AppSettings,
  ConnectionState,
  HeaterStatus,
  LiveStatusMessage,
  RunCommandBody,
  StatusEnvelope,
} from "./types";

type SubscriptionOptions = {
  onStatus: (message: LiveStatusMessage) => void;
  onConnectionChange?: (state: ConnectionState) => void;
};

export class DeviceClient {
  private readonly baseUrl: string;
  private readonly wsUrl: string;
  private readonly pollIntervalMs: number;
  private readonly reconnectIntervalMs: number;

  constructor(
    settings: Pick<AppSettings, "mode" | "deviceHost">,
    pollIntervalMs = 2500,
    reconnectIntervalMs = 3000,
  ) {
    this.baseUrl = normalizeDeviceBaseUrl(settings.mode, settings.deviceHost);
    this.wsUrl = toWebSocketUrl(this.baseUrl);
    this.pollIntervalMs = pollIntervalMs;
    this.reconnectIntervalMs = reconnectIntervalMs;
  }

  async getStatus() {
    return this.get<HeaterStatus>("/api/status");
  }

  async setSetpoint(setpointF: number) {
    return this.post<HeaterStatus>("/api/setpoint", { setpointF });
  }

  async setRunning(command: RunCommandBody) {
    return this.post<HeaterStatus>("/api/run", command);
  }

  async emergencyStop() {
    return this.post<HeaterStatus>("/api/estop", {});
  }

  subscribe(options: SubscriptionOptions) {
    if (typeof window === "undefined") {
      return () => undefined;
    }

    let disposed = false;
    let socket: WebSocket | null = null;
    let pollTimer: number | null = null;
    let reconnectTimer: number | null = null;

    const fetchStatus = async () => {
      try {
        const status = await this.getStatus();
        options.onStatus({
          status,
          transport: "rest",
          receivedAt: new Date().toISOString(),
        });
        options.onConnectionChange?.("polling");
      } catch {
        options.onConnectionChange?.("offline");
      }
    };

    const stopPolling = () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const startPolling = () => {
      if (pollTimer !== null) {
        return;
      }

      void fetchStatus();
      pollTimer = window.setInterval(() => {
        void fetchStatus();
      }, this.pollIntervalMs);
    };

    const scheduleReconnect = () => {
      if (reconnectTimer !== null || disposed) {
        return;
      }

      reconnectTimer = window.setTimeout(() => {
        reconnectTimer = null;
        connect();
      }, this.reconnectIntervalMs);
    };

    const connect = () => {
      if (disposed || typeof WebSocket === "undefined") {
        startPolling();
        return;
      }

      options.onConnectionChange?.("connecting");

      try {
        socket = new WebSocket(this.wsUrl);
      } catch {
        startPolling();
        scheduleReconnect();
        return;
      }

      socket.addEventListener("open", () => {
        stopPolling();
        options.onConnectionChange?.("live");
        void this.getStatus()
          .then((status) => {
            options.onStatus({
              status,
              transport: "rest",
              receivedAt: new Date().toISOString(),
            });
          })
          .catch(() => undefined);
      });

      socket.addEventListener("message", (event) => {
        try {
          const parsed = JSON.parse(event.data) as StatusEnvelope | HeaterStatus;
          const status = "status" in parsed ? parsed.status : parsed;
          options.onStatus({
            status,
            transport: "ws",
            receivedAt: new Date().toISOString(),
          });
          options.onConnectionChange?.("live");
        } catch {
          options.onConnectionChange?.("polling");
        }
      });

      socket.addEventListener("close", () => {
        if (disposed) {
          return;
        }

        options.onConnectionChange?.("polling");
        startPolling();
        scheduleReconnect();
      });

      socket.addEventListener("error", () => {
        options.onConnectionChange?.("polling");
      });
    };

    void fetchStatus();
    connect();

    return () => {
      disposed = true;
      stopPolling();

      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }

      if (socket) {
        socket.close();
      }
    };
  }

  private async get<T>(path: string) {
    const response = await fetch(new URL(path, this.baseUrl), {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Request failed for ${path}`);
    }

    return (await response.json()) as T;
  }

  private async post<T>(path: string, body: unknown) {
    const response = await fetch(new URL(path, this.baseUrl), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`Request failed for ${path}`);
    }

    return (await response.json()) as T;
  }
}
