"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  ActivitySquare,
  Gauge,
  RadioTower,
  ScrollText,
  Settings2,
} from "lucide-react";
import { useControlRoom } from "./providers/control-room-provider";
import { cn, formatDateTime } from "@/lib/heater/utils";
import { Panel, StatusPill } from "./ui/panel";

const navigation = [
  { href: "/", label: "Dashboard", icon: Gauge },
  { href: "/settings", label: "Settings", icon: Settings2 },
  { href: "/logs", label: "Logs", icon: ScrollText },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { settings, connectionState, transport, lastUpdatedAt } = useControlRoom();

  return (
    <div className="relative min-h-screen overflow-hidden bg-transparent">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.12),transparent_32%),radial-gradient(circle_at_bottom_right,rgba(245,158,11,0.08),transparent_28%)]" />
      <div className="relative mx-auto flex min-h-screen max-w-[1680px] flex-col gap-6 px-4 py-5 md:px-6 lg:flex-row lg:px-8">
        <aside className="lg:w-[296px] lg:flex-none">
          <Panel className="sticky top-5 h-full min-h-[220px] p-0">
            <div className="border-b border-white/8 px-5 py-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-cyan-300/70">
                Little Heater Babby
              </p>
              <div className="mt-3 space-y-2">
                <h1 className="text-2xl font-semibold tracking-tight text-white">
                  Multi-Zone Precision Heat
                </h1>
                <p className="text-sm leading-6 text-slate-400">
                  Local-first control room with live telemetry, run controls, and
                  fallback polling for ESP32 transport swaps.
                </p>
              </div>
            </div>

            <nav className="grid gap-2 p-4">
              {navigation.map(({ href, label, icon: Icon }) => {
                const active = pathname === href;

                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm transition",
                      active
                        ? "border-cyan-300/30 bg-cyan-400/12 text-white"
                        : "border-transparent bg-transparent text-slate-400 hover:border-white/8 hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-4 px-5 py-5">
              <div className="space-y-2 rounded-2xl border border-white/8 bg-white/4 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-[0.24em] text-slate-500">
                    Transport
                  </span>
                  <StatusPill
                    tone={
                      connectionState === "live"
                        ? "live"
                        : connectionState === "offline"
                          ? "critical"
                          : "warning"
                    }
                  >
                    <RadioTower className="h-3.5 w-3.5" />
                    {connectionState}
                  </StatusPill>
                </div>
                <div className="flex items-center justify-between text-sm text-slate-300">
                  <span>{settings.mode === "mock" ? "Local mock device" : "Remote ESP32"}</span>
                  <span className="font-mono uppercase text-slate-500">{transport}</span>
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-white/8 bg-white/4 p-4 text-sm text-slate-400">
                <div className="flex items-center gap-2 text-slate-200">
                  <ActivitySquare className="h-4 w-4 text-emerald-300" />
                  Last sample
                </div>
                <p>{formatDateTime(lastUpdatedAt)}</p>
                <p className="font-mono text-xs text-slate-500">
                  {settings.deviceHost || "same-origin mock transport"}
                </p>
              </div>
            </div>
          </Panel>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
