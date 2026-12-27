"use client";

import { useCallback, useMemo, useState } from "react";
import {
  DEFAULT_PID_DRONE_PARAMS,
  DRONE_MAX_Y,
  DRONE_MIN_Y,
  type PidDroneParams,
  computeOvershootPercent,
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
const SHAFT_H = 220;
const PLOT_W = 460;
const PLOT_H = 220;

function mapAltY(y: number, h: number, padT = 16, padB = 22): number {
  const innerH = h - padT - padB;
  return padT + innerH - ((y - DRONE_MIN_Y) / (DRONE_MAX_Y - DRONE_MIN_Y)) * innerH;
}

const PRESETS: Array<{ label: string; patch: Partial<PidDroneParams> }> = [
  { label: "P only", patch: { kp: 14, ki: 0, kd: 0 } },
  { label: "P + D (sags)", patch: { kp: 12, ki: 0, kd: 6.5 } },
  { label: "Tuned PID", patch: { kp: 16, ki: 6.0, kd: 7.5 } },
];

export default function HoverDronePID() {
  const [params, setParams] = useState<PidDroneParams>({
    ...DEFAULT_PID_DRONE_PARAMS,
    kp: 14,
    ki: 0,
    kd: 0,
  });
  const [state, setState] = useState(() =>
    createInitialPidDroneState({
      ...DEFAULT_PID_DRONE_PARAMS,
      kp: 14,
      ki: 0,
      kd: 0,
    })
  );
  const [running, setRunning] = useState(true);

  const resetWith = useCallback((next: PidDroneParams) => {
    setParams(next);
    setState(createInitialPidDroneState(next));
    setRunning(true);
  }, []);

  const updateParam = useCallback(
    <K extends keyof PidDroneParams>(key: K, value: PidDroneParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  useSimulationLoop({
    running,
    fixedDt: 1 / 60,
    onStep: (dt) => {
      setState((prev) => stepPidDrone(prev, params, dt));
    },
  });

  const { plotPoints, targetPlotY, bandTopY, bandH } = useMemo(() => {
    const tEnd = Math.max(8, state.t);
    const tStart = Math.max(0, tEnd - 8);
    const padL = 34;
    const padR = 14;
    const innerW = PLOT_W - padL - padR;

    const pts = state.history
      .filter((s) => s.t >= tStart)
      .map((s) => {
        const px = padL + ((s.t - tStart) / (tEnd - tStart)) * innerW;
        const py = mapAltY(s.y, PLOT_H);
        return `${px.toFixed(1)},${py.toFixed(1)}`;
      })
      .join(" ");

    const yT = mapAltY(params.targetY, PLOT_H);
    const yHi = mapAltY(params.targetY + 0.12, PLOT_H);
    const yLo = mapAltY(params.targetY - 0.12, PLOT_H);

    return {
      plotPoints: pts,
      targetPlotY: yT,
      bandTopY: yHi,
      bandH: Math.max(2, yLo - yHi),
    };
  }, [state.history, state.t, params.targetY]);

  const overshoot = computeOvershootPercent(state, params.targetY);
  const challengePassed =
    state.settledAt !== null && state.settledAt <= 2.5 && overshoot <= 10;

  const droneSvgY = mapAltY(state.y, SHAFT_H);
  const targetShaftY = mapAltY(params.targetY, SHAFT_H);
  const thrustScale = Math.min(34, (state.thrust / params.maxThrust) * 34);

  return (
    <WidgetContainer
      title="1D Hover Drone PID Playground"
      description="Tune Kp, Ki, and Kd to hold a 1 kg drone at 3.0 m altitude under gravity and wind gusts."
      prompt="Start in P only and watch it bounce forever. Add Kd to damp the bounce, and notice it now sags below 3.0 m because gravity needs steady upward thrust even at zero error. Add Ki to remove the sag, then push Wind Force to test disturbance rejection."
      onReset={() =>
        resetWith({ ...DEFAULT_PID_DRONE_PARAMS, kp: 14, ki: 0, kd: 0 })
      }
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            challengePassed
              ? "bg-success/10 text-success"
              : state.settledAt !== null
                ? "bg-accent/10 text-accent-dark"
                : "bg-surface text-muted ring-1 ring-inset ring-border"
          }`}
        >
          {challengePassed
            ? `Challenge passed (${state.settledAt?.toFixed(1)} s)`
            : state.settledAt !== null
              ? `Settled at ${state.settledAt.toFixed(1)} s`
              : "Unsettled"}
        </span>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PlaybackBar
            running={running}
            onToggleRun={() => setRunning((r) => !r)}
            onReset={() => resetWith(params)}
          />
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => resetWith({ ...params, ...preset.patch })}
                className="min-h-8 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-muted transition-colors hover:border-foreground/25 hover:text-foreground"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-[150px_1fr]">
          {/* Vertical 1D Drone Shaft */}
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            <svg
              viewBox={`0 0 ${SHAFT_W} ${SHAFT_H}`}
              className="block h-auto w-full"
              role="img"
              aria-label="1D vertical hover drone altitude view"
            >
              {/* Target line */}
              <line
                x1={14}
                y1={targetShaftY}
                x2={SHAFT_W - 14}
                y2={targetShaftY}
                stroke="#3b82f6"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              <text
                x={SHAFT_W - 14}
                y={targetShaftY - 4}
                textAnchor="end"
                fontSize={10}
                fontWeight={600}
                fill="#93c5fd"
              >
                3.0 m
              </text>

              {/* Ground */}
              <line
                x1={12}
                y1={mapAltY(0, SHAFT_H)}
                x2={SHAFT_W - 12}
                y2={mapAltY(0, SHAFT_H)}
                stroke="#475569"
                strokeWidth={2}
              />

              {/* Wind arrow if active */}
              {Math.abs(params.windForce) > 0.1 && (
                <g>
                  <line
                    x1={26}
                    y1={params.windForce > 0 ? 74 : 36}
                    x2={26}
                    y2={params.windForce > 0 ? 36 : 74}
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                  <text x={32} y={58} fontSize={9} fill="#b45309" fontWeight={600}>
                    Wind
                  </text>
                </g>
              )}

              {/* Thrust plumes */}
              {thrustScale > 1 && (
                <g>
                  <line
                    x1={SHAFT_W / 2 - 20}
                    y1={droneSvgY + 6}
                    x2={SHAFT_W / 2 - 20}
                    y2={droneSvgY + 6 + thrustScale}
                    stroke="#3b82f6"
                    strokeWidth={3}
                    strokeOpacity={0.65}
                    strokeLinecap="round"
                  />
                  <line
                    x1={SHAFT_W / 2 + 20}
                    y1={droneSvgY + 6}
                    x2={SHAFT_W / 2 + 20}
                    y2={droneSvgY + 6 + thrustScale}
                    stroke="#3b82f6"
                    strokeWidth={3}
                    strokeOpacity={0.65}
                    strokeLinecap="round"
                  />
                </g>
              )}

              {/* Quadrotor body */}
              <g transform={`translate(${SHAFT_W / 2}, ${droneSvgY})`}>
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
                <line
                  x1={-32}
                  y1={-4}
                  x2={-12}
                  y2={-4}
                  stroke="#3b82f6"
                  strokeWidth={2}
                />
                <line
                  x1={12}
                  y1={-4}
                  x2={32}
                  y2={-4}
                  stroke="#3b82f6"
                  strokeWidth={2}
                />
              </g>

              <text
                x={SHAFT_W / 2}
                y={SHAFT_H - 6}
                textAnchor="middle"
                fontSize={10}
                fill="#6b7280"
                className="font-mono"
              >
                y = {state.y.toFixed(2)} m
              </text>
            </svg>
          </div>

          {/* Altitude vs Time Plot */}
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            <svg
              viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
              className="block h-auto w-full"
              role="img"
              aria-label="Drone altitude versus time chart"
            >
              <rect
                x={34}
                y={bandTopY}
                width={PLOT_W - 48}
                height={bandH}
                fill="#3b82f6"
                opacity={0.16}
              />
              <line
                x1={34}
                y1={targetPlotY}
                x2={PLOT_W - 14}
                y2={targetPlotY}
                stroke="#60a5fa"
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
              {[0, 1, 2, 3, 4, 5].map((alt) => {
                const gy = mapAltY(alt, PLOT_H);
                return (
                  <g key={alt}>
                    <line
                      x1={34}
                      y1={gy}
                      x2={PLOT_W - 14}
                      y2={gy}
                      stroke="#1e293b"
                      strokeWidth={1}
                    />
                    <text
                      x={29}
                      y={gy + 3}
                      textAnchor="end"
                      fontSize={10}
                      fill="#94a3b8"
                    >
                      {alt}m
                    </text>
                  </g>
                );
              })}
              <line
                x1={34}
                y1={14}
                x2={34}
                y2={PLOT_H - 22}
                stroke="#334155"
                strokeWidth={1}
              />
              <text
                x={PLOT_W - 14}
                y={PLOT_H - 6}
                textAnchor="end"
                fontSize={10}
                fill="#94a3b8"
              >
                Rolling 8 s window · Peak overshoot: {overshoot.toFixed(0)}%
              </text>
              {plotPoints && (
                <polyline
                  points={plotPoints}
                  fill="none"
                  stroke="#e6ebf5"
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              )}
            </svg>
          </div>
        </div>

        {/* Live P / I / D contribution readout */}
        <div className="grid grid-cols-4 gap-2 rounded-lg border border-border bg-surface p-3 text-center">
          <div>
            <div className="text-[11px] font-medium text-muted">P term</div>
            <div className="font-mono text-xs font-semibold text-accent-dark">
              {state.pTerm >= 0 ? "+" : ""}
              {state.pTerm.toFixed(1)} N
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">I term</div>
            <div className="font-mono text-xs font-semibold text-success">
              {state.iTerm >= 0 ? "+" : ""}
              {state.iTerm.toFixed(1)} N
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">D term</div>
            <div className="font-mono text-xs font-semibold text-warning">
              {state.dTerm >= 0 ? "+" : ""}
              {state.dTerm.toFixed(1)} N
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">
              Thrust (max {params.maxThrust}N)
            </div>
            <div className="font-mono text-xs font-semibold text-foreground">
              {state.thrust.toFixed(1)} N
            </div>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Proportional (Kp)"
            value={params.kp}
            min={0}
            max={35}
            step={0.5}
            formatValue={(v) => v.toFixed(1)}
            onChange={(v) => updateParam("kp", v)}
          />
          <SliderControl
            label="Integral (Ki)"
            value={params.ki}
            min={0}
            max={15}
            step={0.5}
            formatValue={(v) => v.toFixed(1)}
            onChange={(v) => updateParam("ki", v)}
          />
          <SliderControl
            label="Derivative (Kd)"
            value={params.kd}
            min={0}
            max={16}
            step={0.5}
            formatValue={(v) => v.toFixed(1)}
            onChange={(v) => updateParam("kd", v)}
          />
          <SliderControl
            label="Wind Gust Force"
            value={params.windForce}
            min={-6}
            max={6}
            step={0.5}
            formatValue={(v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)} N`}
            onChange={(v) => updateParam("windForce", v)}
          />
        </div>
      </div>
    </WidgetContainer>
  );
}
