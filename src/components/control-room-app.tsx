"use client";

import type { ReactNode } from "react";
import { AppShell } from "./app-shell";
import { ControlRoomProvider } from "./providers/control-room-provider";

export function ControlRoomApp({ children }: { children: ReactNode }) {
  return (
    <ControlRoomProvider>
      <AppShell>{children}</AppShell>
    </ControlRoomProvider>
  );
}
