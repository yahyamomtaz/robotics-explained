"use client";

import type { ReactNode } from "react";

interface WidgetContainerProps {
  title: string;
  description?: string;
  prompt?: string;
  onReset?: () => void;
  headerRight?: ReactNode;
  children: ReactNode;
}

export function WidgetContainer({
  title,
  description,
  prompt,
  onReset,
  headerRight,
  children,
}: WidgetContainerProps) {
  return (
    <div className="widget-container not-prose my-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-widget-border bg-surface px-5 py-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          {description && (
            <p className="mt-0.5 text-xs text-muted">{description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {headerRight}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              aria-label="Reset widget"
              className="rounded-md px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-foreground/5 hover:text-foreground"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="p-5">{children}</div>

      {prompt && (
        <div className="border-t border-widget-border bg-success/5 px-5 py-4">
          <div className="mb-1 text-xs font-bold uppercase tracking-widest text-success">
            Try it
          </div>
          <p className="text-sm leading-relaxed text-foreground/80">{prompt}</p>
        </div>
      )}
    </div>
  );
}

export function WidgetSkeleton({ title }: { title: string }) {
  return (
    <div className="widget-container not-prose my-8">
      <div className="border-b border-widget-border bg-surface px-5 py-3">
        <div className="text-sm font-semibold text-muted">{title}</div>
      </div>
      <div className="p-5">
        <div className="h-52 animate-pulse rounded-lg bg-surface" />
      </div>
    </div>
  );
}

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  formatValue?: (val: number) => string;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function SliderControl({
  label,
  value,
  min,
  max,
  step = 0.1,
  unit = "",
  formatValue,
  onChange,
  disabled = false,
}: SliderControlProps) {
  const display = formatValue ? formatValue(value) : `${value}${unit}`;
  return (
    <label className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
      <div className="flex items-center justify-between sm:w-40 sm:shrink-0">
        <span className="text-xs font-medium text-muted">{label}</span>
        <span className="font-mono text-xs font-medium text-foreground sm:hidden">
          {display}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 flex-1 cursor-pointer accent-accent disabled:cursor-not-allowed disabled:opacity-40"
      />
      <span className="hidden w-20 shrink-0 text-right font-mono text-xs font-medium text-foreground sm:inline">
        {display}
      </span>
    </label>
  );
}

interface ToggleControlProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function ToggleControl({
  label,
  description,
  checked,
  onChange,
}: ToggleControlProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-10 w-full items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-2 text-left transition-colors hover:border-foreground/20"
    >
      <div>
        <div className="text-xs font-semibold text-foreground">{label}</div>
        {description && (
          <div className="text-[11px] text-muted">{description}</div>
        )}
      </div>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-accent" : "bg-border"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
            checked ? "translate-x-4.5" : "translate-x-1"
          }`}
        />
      </span>
    </button>
  );
}

interface PlaybackBarProps {
  running: boolean;
  onToggleRun: () => void;
  onReset: () => void;
  runLabel?: string;
  pauseLabel?: string;
  statusText?: string;
}

export function PlaybackBar({
  running,
  onToggleRun,
  onReset,
  runLabel = "Run",
  pauseLabel = "Pause",
  statusText,
}: PlaybackBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleRun}
          className={`inline-flex min-h-8 items-center rounded-md px-3.5 py-1.5 text-xs font-semibold text-white transition-colors ${
            running
              ? "bg-slate-600 hover:bg-slate-500"
              : "bg-accent hover:bg-accent-dark"
          }`}
        >
          {running ? pauseLabel : runLabel}
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-8 items-center rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-foreground/25 hover:text-foreground"
        >
          Reset
        </button>
      </div>
      {statusText && (
        <div className="font-mono text-xs text-muted">{statusText}</div>
      )}
    </div>
  );
}
