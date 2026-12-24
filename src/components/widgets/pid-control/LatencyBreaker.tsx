"use client";

import { useCallback, useMemo, useState } from "react";
import {
  DRONE_MAX_Y,
  DRONE_MIN_Y,
  LATENCY_DEMO_PARAMS,
  type PidDroneParams,
  createInitialPidDroneState,
  stepPidDrone,
} from "@/lib/sim/pidDrone";
import { useSimulationLoop } from "@/lib/hooks/useSimulationLoop";
import {
  PlaybackBar,
  SliderControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SHAFT_W = 150;
const SHAFT_H = 200;
const PLOT_W = 460;
const PLOT_H = 200;
const PRESET_MS = [0, 50, 100, 150];

function mapAltY(y: number, h: number): number {
  const padT = 16;
  const padB = 22;
  const innerH = h - padT - padB;
  return padT + innerH - ((y - DRONE_MIN_Y) / (DRONE_MAX_Y - DRONE_MIN_Y)) * innerH;
}

export default function LatencyBreaker() {
  const [params, setParams] = useState<PidDroneParams>(LATENCY_DEMO_PARAMS);
  const [state, setState] = useState(() =>
    createInitialPidDroneState(LATENCY_DEMO_PARAMS)
  );
  const [running, setRunning] = useState(true);

  const resetWithLatency = useCallback((latencyMs: number) => {
    const next = { ...LATENCY_DEMO_PARAMS, latencyMs };
    setParams(next);
    setState(createInitialPidDroneState(next));
    setRunning(true);
  }, []);

  useSimulationLoop({
    running,
    fixedDt: 1 / 60,
    onStep: (dt) => {
      setState((prev) => stepPidDrone(prev, params, dt));
    },
  });

  const plotPoints = useMemo(() => {
    const tEnd = Math.max(7, state.t);
    const tStart = Math.max(0, tEnd - 7);
    const padL = 34;
    const padR = 14;
    const innerW = PLOT_W - padL - padR;

    return state.history
      .filter((s) => s.t >= tStart)
      .map((s) => {
        const px = padL + ((s.t - tStart) / (tEnd - tStart)) * innerW;
        const py = mapAltY(s.y, PLOT_H);
        return `${px.toFixed(1)},${py.toFixed(1)}`;
      })
      .join(" ");
  }, [state.history, state.t]);

  const realY = mapAltY(state.y, SHAFT_H);
  const ghostY = mapAltY(state.lastMeasuredY, SHAFT_H);
  const targetShaftY = mapAltY(params.targetY, SHAFT_H);
  const targetPlotY = mapAltY(params.targetY, PLOT_H);

  const unstable = state.t > 3.5 && state.settledAt === null;

  return (
    <WidgetContainer
      title="Sensor Latency Breaker"
      description="Fixed responsive PID gains (Kp = 36, Ki = 10, Kd = 11.5). Only the sensor delay buffer changes—the dashed ghost shows where the controller thinks the drone is."
      prompt="Compare 0 ms (crisp landing) with 100 ms and 150 ms. Watch the dashed ghost lag behind the real drone, causing the derivative term to push in phase with velocity instead of damping it."
      onReset={() => resetWithLatency(0)}
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
            unstable
              ? "bg-error/10 text-error"
              : state.settledAt !== null
                ? "bg-success/10 text-success"
                : "bg-surface text-muted ring-1 ring-inset ring-border"
          }`}
        >
          {unstable
            ? "Oscillating"
            : state.settledAt !== null
              ? `Stable (${state.settledAt.toFixed(1)} s)`
              : `${params.latencyMs} ms delay`}
        </span>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PlaybackBar
            running={running}
            onToggleRun={() => setRunning((r) => !r)}
            onReset={() => resetWithLatency(params.latencyMs)}
          />
          <div className="flex flex-wrap gap-1.5">
            {PRESET_MS.map((ms) => (
              <button
                key={ms}
                type="button"
                onClick={() => resetWithLatency(ms)}
                className={`min-h-8 rounded-md border px-2.5 text-xs font-medium transition-colors ${
                  params.latencyMs === ms
                    ? "border-accent bg-accent text-white"
                    : "border-border bg-surface text-muted hover:border-foreground/25 hover:text-foreground"
                }`}
              >
                {ms} ms
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-[150px_1fr]">
          {/* Real vs Delayed Ghost Drone */}
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            <svg
              viewBox={`0 0 ${SHAFT_W} ${SHAFT_H}`}
              className="block h-auto w-full"
              role="img"
              aria-label="Real drone position compared with delayed sensor reading ghost"
            >
              <line
                x1={14}
                y1={targetShaftY}
                x2={SHAFT_W - 14}
                y2={targetShaftY}
                stroke="#3b82f6"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />

              {/* Ghost (delayed measurement) */}
              {params.latencyMs > 0 && (
                <g
                  transform={`translate(${SHAFT_W / 2}, ${ghostY})`}
                  opacity={0.45}
                >
                  <line
                    x1={-26}
                    y1={0}
                    x2={26}
                    y2={0}
                    stroke="#f59e0b"
                    strokeWidth={3}
                    strokeDasharray="4 2"
                  />
                  <rect
                    x={-10}
                    y={-5}
                    width={20}
                    height={10}
                    rx={3}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth={1.75}
                    strokeDasharray="3 2"
                  />
                </g>
              )}

              {/* Real drone */}
              <g transform={`translate(${SHAFT_W / 2}, ${realY})`}>
                <line
                  x1={-26}
                  y1={0}
                  x2={26}
                  y2={0}
                  stroke="#e6ebf5"
                  strokeWidth={3.5}
                  strokeLinecap="round"
                />
                <rect x={-10} y={-5} width={20} height={10} rx={3} fill="#e6ebf5" />
              </g>

              <text
                x={SHAFT_W / 2}
                y={SHAFT_H - 6}
                textAnchor="middle"
                fontSize={9.5}
                fill="#94a3b8"
              >
                Solid: real · Dashed: sensed
              </text>
            </svg>
          </div>

          {/* Altitude response plot */}
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            <svg
              viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
              className="block h-auto w-full"
              role="img"
              aria-label="Altitude trajectory under sensor latency"
            >
              <line
                x1={34}
                y1={targetPlotY}
                x2={PLOT_W - 14}
                y2={targetPlotY}
                stroke="#60a5fa"
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
              {[0, 1, 2, 3, 4, 5].map((alt) => (
                <text
                  key={alt}
                  x={29}
                  y={mapAltY(alt, PLOT_H) + 3}
                  textAnchor="end"
                  fontSize={10}
                  fill="#94a3b8"
                >
                  {alt}m
                </text>
              ))}
              <line
                x1={34}
                y1={14}
                x2={34}
                y2={PLOT_H - 22}
                stroke="#334155"
                strokeWidth={1}
              />
              <line
                x1={34}
                y1={PLOT_H - 22}
                x2={PLOT_W - 14}
                y2={PLOT_H - 22}
                stroke="#334155"
                strokeWidth={1}
              />
              {plotPoints && (
                <polyline
                  points={plotPoints}
                  fill="none"
                  stroke={unstable ? "#f87171" : "#e6ebf5"}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              )}
            </svg>
          </div>
        </div>

        <SliderControl
          label="Sensor Latency"
          value={params.latencyMs}
          min={0}
          max={160}
          step={5}
          formatValue={(v) => `${v} ms`}
          onChange={(v) => resetWithLatency(v)}
        />
      </div>
    </WidgetContainer>
  );
}
