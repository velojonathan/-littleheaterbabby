"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/heater/utils";

type Tone = "neutral" | "live" | "warning" | "critical";

const toneClasses: Record<Tone, string> = {
  neutral:
    "border-white/12 bg-white/5 text-slate-200 shadow-[0_0_0_1px_rgba(255,255,255,0.02)]",
  live: "border-emerald-400/30 bg-emerald-400/10 text-emerald-100",
  warning: "border-amber-400/30 bg-amber-400/10 text-amber-100",
  critical: "border-rose-400/30 bg-rose-400/12 text-rose-100",
};

export function Panel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-[28px] border border-white/10 bg-slate-950/70 p-5 shadow-[0_18px_60px_rgba(6,10,27,0.45)] backdrop-blur-xl",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-cyan-300/70">
          {eyebrow}
        </p>
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
            {title}
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-slate-300">
            {description}
          </p>
        </div>
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </div>
  );
}

export function StatusPill({
  tone = "neutral",
  children,
}: {
  tone?: Tone;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium tracking-wide",
        toneClasses[tone],
      )}
    >
      {children}
    </span>
  );
}

export function MetricValue({
  value,
  unit,
}: {
  value: string;
  unit?: string;
}) {
  return (
    <div className="flex items-end gap-2">
      <span className="text-3xl font-semibold tracking-tight text-white">
        {value}
      </span>
      {unit ? (
        <span className="pb-1 text-xs uppercase tracking-[0.24em] text-slate-500">
          {unit}
        </span>
      ) : null}
    </div>
  );
}

export function Meter({
  value,
  label,
  className,
}: {
  value: number;
  label?: string;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      {label ? (
        <div className="flex items-center justify-between text-xs uppercase tracking-[0.2em] text-slate-500">
          <span>{label}</span>
          <span>{Math.round(value)}%</span>
        </div>
      ) : null}
      <div className="h-2 overflow-hidden rounded-full bg-white/8">
        <div
          className="h-full rounded-full bg-[linear-gradient(90deg,#38bdf8_0%,#14b8a6_45%,#f59e0b_100%)] transition-[width] duration-500"
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

export function PrimaryButton({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center rounded-2xl border border-cyan-300/25 bg-cyan-400/12 px-4 py-2.5 text-sm font-medium text-cyan-50 transition hover:border-cyan-300/50 hover:bg-cyan-300/16 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-100 transition hover:border-white/20 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
    >
      {children}
    </button>
  );
}
