# Little Heater Babby

Local-first Next.js dashboard for an ESP32-based multi-zone precision heater controller with live WebSocket telemetry, REST fallback, controls, charts, settings, and session logs.

## Overview

A local-first web dashboard for an ESP32-based multi-zone precision heater controller.

Built with Next.js, TypeScript, Tailwind CSS, Recharts, and a WebSocket-first device client with REST fallback, this prototype is designed for commissioning, live monitoring, manual control, and session logging of a 2 to 4 zone heater system using PT1000-based temperature sensors.

## Features

- Live dashboard for heater state, setpoint, faults, sensor temperatures, and zone outputs
- Start, stop, emergency stop, and optional manual zone test mode
- Real-time temperature and heater output charts
- Settings for device host, sensor labels, calibration offsets, PID values, and max temperature limit
- Session history with CSV and JSON export
- Mock device mode for UI-first development before firmware integration

## Stack

- Next.js
- TypeScript
- Tailwind CSS
- Recharts
- WebSocket for live updates
- REST fallback

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` to use the dashboard.

## Prototype Status

This repo currently uses a mock device transport and local custom WebSocket server to simulate the ESP32 controller before connecting to real hardware.
