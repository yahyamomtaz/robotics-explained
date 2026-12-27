"use client";

import { useCallback, useMemo, useState } from "react";
import {
  DEFAULT_BANGBANG_PARAMS,
  type BangBangParams,
  createInitialBangBangState,
  stepBangBang,
} from "@/lib/sim/bangBang";
import { useSimulationLoop } from "@/lib/hooks/useSimulationLoop";
import {
  PlaybackBar,
  SliderControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const RAIL_W = 640;
const RAIL_H = 104;
const PLOT_W = 640;
const PLOT_H = 150;
const X_MIN = -1;
const X_MAX = 10;

function railX(x: number): number {
  return 28 + ((x - X_MIN) / (X_MAX - X_MIN)) * (RAIL_W - 56);
}

export default function BangBangChatter() {
  const [params, setParams] = useState<BangBangParams>(DEFAULT_BANGBANG_PARAMS);
  const [state, setState] = useState(() =>
    createInitialBangBangState(DEFAULT_BANGBANG_PARAMS)
  );
  const [running, setRunning] = useState(true);

  const handleReset = useCallback(() => {
    setState(createInitialBangBangState(params));
    setRunning(true);
  }, [params]);

  const updateParam = useCallback(
    <K extends keyof BangBangParams>(key: K, value: BangBangParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  useSimulationLoop({
    running,
    fixedDt: 1 / 60,
    onStep: (dt) => {
      setState((prev) => stepBangBang(prev, params, dt));
    },
  });

  const { plotPoints, targetLineY, deadbandTopY, deadbandHeight } =
    useMemo(() => {
      const history = state.history;
      const tEnd = Math.max(8, state.t);
      const tStart = Math.max(0, tEnd - 8);
      const padL = 36;
      const padR = 16;
      const padT = 14;
      const padB = 22;
      const innerW = PLOT_W - padL - padR;
      const innerH = PLOT_H - padT - padB;

      const mapX = (t: number) => padL + ((t - tStart) / (tEnd - tStart)) * innerW;
      const mapY = (x: number) =>
        padT + innerH - ((x - X_MIN) / (X_MAX - X_MIN)) * innerH;

      const pts = history
        .filter((s) => s.t >= tStart)
        .map((s) => `${mapX(s.t).toFixed(1)},${mapY(s.x).toFixed(1)}`)
        .join(" ");

      const yTarget = mapY(params.targetX);
      const yUpper = mapY(params.targetX + params.deadband);
      const yLower = mapY(params.targetX - params.deadband);

      return {
        plotPoints: pts,
        targetLineY: yTarget,
        deadbandTopY: yUpper,
        deadbandHeight: Math.max(0, yLower - yUpper),
      };
    }, [state.history, state.t, params.targetX, params.deadband]);

  const error = params.targetX - state.x;
  const cartPx = railX(state.x);
  const targetPx = railX(params.targetX);
  const deadbandPx = (params.deadband / (X_MAX - X_MIN)) * (RAIL_W - 56);

  return (
    <WidgetContainer
      title="Bang-Bang Control & Chattering"
      description="A binary closed-loop rule (full forward if behind, full reverse if ahead) handles disturbances, but chatters around the target."
      prompt="Watch the cart overshoot and chatter around the target. Increase Sample Interval Δt or Mass to make chattering worse, then add a small Deadband and a Wind Force to see the trade-off."
      onReset={() => {
        setParams(DEFAULT_BANGBANG_PARAMS);
        setState(createInitialBangBangState(DEFAULT_BANGBANG_PARAMS));
        setRunning(true);
      }}
      headerRight={
        <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-[11px] font-semibold text-muted ring-1 ring-inset ring-border">
          Crossings: {state.crossings}
        </span>
      }
    >
      <div className="space-y-4">
        <PlaybackBar
          running={running}
          onToggleRun={() => setRunning((r) => !r)}
          onReset={handleReset}
          statusText={`x = ${state.x.toFixed(2)} m · e = ${error.toFixed(2)} m · u = ${state.u >= 0 ? "+" : ""}${state.u.toFixed(1)} N`}
        />

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${RAIL_W} ${RAIL_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="1D cart moving along a rail under bang-bang control"
          >
            <line
              x1={28}
              y1={64}
              x2={RAIL_W - 28}
              y2={64}
              stroke="#334155"
              strokeWidth={4}
              strokeLinecap="round"
            />
            {[0, 2, 4, 6, 8, 10].map((tick) => (
              <g key={tick}>
                <line
                  x1={railX(tick)}
                  y1={64}
                  x2={railX(tick)}
                  y2={72}
                  stroke="#64748b"
                  strokeWidth={1.5}
                />
                <text
                  x={railX(tick)}
                  y={86}
                  textAnchor="middle"
                  fontSize={10}
                  fill="#94a3b8"
                >
                  {tick}m
                </text>
              </g>
            ))}

            {params.deadband > 0 && (
              <rect
                x={targetPx - deadbandPx}
                y={22}
                width={deadbandPx * 2}
                height={42}
                fill="#3b82f6"
                opacity={0.18}
              />
            )}

            <line
              x1={targetPx}
              y1={16}
              x2={targetPx}
              y2={64}
              stroke="#60a5fa"
              strokeWidth={2}
              strokeDasharray="4 3"
            />
            <text
              x={targetPx}
              y={13}
              textAnchor="middle"
              fontSize={10}
              fontWeight={700}
              fill="#93c5fd"
            >
              Target ({params.targetX.toFixed(1)} m)
            </text>

            {state.u !== 0 && (
              <g>
                <line
                  x1={cartPx + (state.u > 0 ? 18 : -18)}
                  y1={46}
                  x2={cartPx + (state.u > 0 ? 44 : -44)}
                  y2={46}
                  stroke={state.u > 0 ? "#3b82f6" : "#f59e0b"}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
                <polygon
                  points={
                    state.u > 0
                      ? `${cartPx + 48},46 ${cartPx + 40},41 ${cartPx + 40},51`
                      : `${cartPx - 48},46 ${cartPx - 40},41 ${cartPx - 40},51`
                  }
                  fill={state.u > 0 ? "#3b82f6" : "#f59e0b"}
                />
              </g>
            )}

            <rect
              x={cartPx - 16}
              y={34}
              width={32}
              height={22}
              rx={5}
              fill="#e6ebf5"
            />
            <circle cx={cartPx - 9} cy={60} r={4} fill="#94a3b8" />
            <circle cx={cartPx + 9} cy={60} r={4} fill="#94a3b8" />
          </svg>
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="Position versus time graph showing oscillation around target"
          >
            {params.deadband > 0 && (
              <rect
                x={36}
                y={deadbandTopY}
                width={PLOT_W - 52}
                height={deadbandHeight}
                fill="#3b82f6"
                opacity={0.16}
              />
            )}
            <line
              x1={36}
              y1={targetLineY}
              x2={PLOT_W - 16}
              y2={targetLineY}
              stroke="#60a5fa"
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
            <line
              x1={36}
              y1={14}
              x2={36}
              y2={PLOT_H - 22}
              stroke="#222b3b"
              strokeWidth={1}
            />
            <line
              x1={36}
              y1={PLOT_H - 22}
              x2={PLOT_W - 16}
              y2={PLOT_H - 22}
              stroke="#222b3b"
              strokeWidth={1}
            />
            <text x={32} y={20} textAnchor="end" fontSize={10} fill="#94a3b8">
              10m
            </text>
            <text
              x={32}
              y={PLOT_H - 20}
              textAnchor="end"
              fontSize={10}
              fill="#94a3b8"
            >
              -1m
            </text>
            <text
              x={PLOT_W - 16}
              y={PLOT_H - 6}
              textAnchor="end"
              fontSize={10}
              fill="#94a3b8"
            >
              Time (rolling 8 s window)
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

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Sample Interval Δt"
            value={params.controlDt}
            min={0.01}
            max={0.35}
            step={0.01}
            formatValue={(v) => `${Math.round(v * 1000)} ms`}
            onChange={(v) => updateParam("controlDt", v)}
          />
          <SliderControl
            label="Cart Mass (Inertia)"
            value={params.mass}
            min={0.5}
            max={3.5}
            step={0.1}
            formatValue={(v) => `${v.toFixed(1)} kg`}
            onChange={(v) => updateParam("mass", v)}
          />
          <SliderControl
            label="Deadband Radius"
            value={params.deadband}
            min={0}
            max={0.6}
            step={0.05}
            formatValue={(v) => `±${v.toFixed(2)} m`}
            onChange={(v) => updateParam("deadband", v)}
          />
          <SliderControl
            label="Wind / Slope Force"
            value={params.disturbanceForce}
            min={-3.5}
            max={3.5}
            step={0.25}
            formatValue={(v) => `${v >= 0 ? "+" : ""}${v.toFixed(2)} N`}
            onChange={(v) => updateParam("disturbanceForce", v)}
          />
        </div>
      </div>
    </WidgetContainer>
  );
}
