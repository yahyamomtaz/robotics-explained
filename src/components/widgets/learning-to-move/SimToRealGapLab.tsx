"use client";

import { useCallback, useState } from "react";
import {
  CART_LIMIT,
  type CartPoleParams,
  type CartPoleState,
  DEFAULT_CART_POLE_PARAMS,
  REAL_HARDWARE_SHIFT,
  createInitialCartPoleState,
  stepCartPole,
} from "@/lib/sim/learning";
import { useSimulationLoop } from "@/lib/hooks/useSimulationLoop";
import {
  PlaybackBar,
  SliderControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 260;
const SVG_H = 175;
const RAIL_Y = 132;
const POLE_PX = 76;

function mapCartX(x: number): number {
  return SVG_W / 2 + (x / CART_LIMIT) * (SVG_W / 2 - 28);
}

function CartPoleCanvas({
  title,
  state,
  accent,
}: {
  title: string;
  state: CartPoleState;
  accent: string;
}) {
  const cx = mapCartX(state.x);
  const tipX = cx + Math.sin(state.theta) * POLE_PX;
  const tipY = RAIL_Y - 12 - Math.cos(state.theta) * POLE_PX;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <span className="text-xs font-semibold text-foreground">{title}</span>
        <span
          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
            state.fallen
              ? "bg-error/15 text-error"
              : "bg-success/15 text-success"
          }`}
        >
          {state.fallen ? `Fell at ${state.t.toFixed(1)}s` : `${state.t.toFixed(1)}s`}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="block h-auto w-full"
        role="img"
        aria-label={`${title} cart-pole balance simulation`}
      >
        {/* Rail */}
        <line
          x1={18}
          y1={RAIL_Y}
          x2={SVG_W - 18}
          y2={RAIL_Y}
          stroke="#334155"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <line
          x1={SVG_W / 2}
          y1={RAIL_Y - 6}
          x2={SVG_W / 2}
          y2={RAIL_Y + 6}
          stroke="#475569"
          strokeWidth={1.5}
        />

        {/* Cart */}
        <rect
          x={cx - 20}
          y={RAIL_Y - 14}
          width={40}
          height={16}
          rx={4}
          fill={state.fallen ? "#451a1a" : "#e6ebf5"}
          stroke={state.fallen ? "#f87171" : accent}
          strokeWidth={1.75}
        />

        {/* Inverted pole */}
        <line
          x1={cx}
          y1={RAIL_Y - 12}
          x2={tipX}
          y2={tipY}
          stroke={state.fallen ? "#f87171" : accent}
          strokeWidth={5.5}
          strokeLinecap="round"
        />
        <circle cx={cx} cy={RAIL_Y - 12} r={4} fill="#0f141f" stroke="#e6ebf5" strokeWidth={1.5} />
        <circle cx={tipX} cy={tipY} r={6} fill={state.fallen ? "#f87171" : "#fbbf24"} />

        <text
          x={SVG_W / 2}
          y={SVG_H - 10}
          textAnchor="middle"
          fontSize={10}
          fill="#94a3b8"
          className="font-mono"
        >
          θ = {((state.theta * 180) / Math.PI).toFixed(1)}°
        </text>
      </svg>
    </div>
  );
}

export default function SimToRealGapLab() {
  const [env, setEnv] = useState<Omit<CartPoleParams, "policy">>({
    massScale: DEFAULT_CART_POLE_PARAMS.massScale,
    friction: DEFAULT_CART_POLE_PARAMS.friction,
    latencyMs: DEFAULT_CART_POLE_PARAMS.latencyMs,
    initialAngleRad: DEFAULT_CART_POLE_PARAMS.initialAngleRad,
  });
  const [nomState, setNomState] = useState<CartPoleState>(() =>
    createInitialCartPoleState({ ...DEFAULT_CART_POLE_PARAMS, policy: "nominal" })
  );
  const [randState, setRandState] = useState<CartPoleState>(() =>
    createInitialCartPoleState({
      ...DEFAULT_CART_POLE_PARAMS,
      policy: "randomized",
    })
  );
  const [running, setRunning] = useState(true);

  const resetWith = useCallback(
    (nextEnv: Omit<CartPoleParams, "policy">) => {
      setEnv(nextEnv);
      setNomState(createInitialCartPoleState({ ...nextEnv, policy: "nominal" }));
      setRandState(
        createInitialCartPoleState({ ...nextEnv, policy: "randomized" })
      );
      setRunning(true);
    },
    []
  );

  useSimulationLoop({
    running: running && (!nomState.fallen || !randState.fallen),
    fixedDt: 1 / 60,
    onStep: (dt) => {
      setNomState((prev) =>
        stepCartPole(prev, { ...env, policy: "nominal" }, dt)
      );
      setRandState((prev) =>
        stepCartPole(prev, { ...env, policy: "randomized" }, dt)
      );
    },
  });

  const isRealPreset =
    env.latencyMs === REAL_HARDWARE_SHIFT.latencyMs &&
    env.massScale === REAL_HARDWARE_SHIFT.massScale;

  return (
    <WidgetContainer
      title="Sim-to-Real Gap & Domain Randomization"
      description="Both policies run simultaneously on the exact same physical cart-pole. Compare an aggressive policy trained in a clean nominal simulator against one trained under domain randomization."
      prompt="In Clean Simulator, both policies balance effortlessly. Now tap 'Deploy to Real Hardware' (adds +25% mass, extra rail friction, and 72 ms actuator delay)—the nominal policy collapses immediately while the randomized policy stays upright."
      onReset={() =>
        resetWith({
          massScale: 1.0,
          friction: 0.05,
          latencyMs: 0,
          initialAngleRad: 0.14,
        })
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PlaybackBar
            running={running}
            onToggleRun={() => setRunning((r) => !r)}
            onReset={() => resetWith(env)}
          />
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() =>
                resetWith({
                  massScale: 1.0,
                  friction: 0.05,
                  latencyMs: 0,
                  initialAngleRad: 0.14,
                })
              }
              className={`min-h-8 rounded-md border px-3 text-xs font-medium transition-colors ${
                !isRealPreset
                  ? "border-accent bg-accent text-white"
                  : "border-border bg-surface text-muted hover:text-foreground"
              }`}
            >
              Clean Simulator
            </button>
            <button
              type="button"
              onClick={() => resetWith(REAL_HARDWARE_SHIFT)}
              className={`min-h-8 rounded-md border px-3 text-xs font-semibold transition-colors ${
                isRealPreset
                  ? "border-warning bg-warning text-slate-950"
                  : "border-border bg-surface text-foreground hover:border-warning"
              }`}
            >
              Deploy to Real Hardware
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <CartPoleCanvas
            title="Nominal-Sim Policy"
            state={nomState}
            accent="#60a5fa"
          />
          <CartPoleCanvas
            title="Domain-Randomized Policy"
            state={randState}
            accent="#34d399"
          />
        </div>

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Actuator Latency"
            value={env.latencyMs}
            min={0}
            max={88}
            step={4}
            formatValue={(v) => `${v} ms`}
            onChange={(v) => resetWith({ ...env, latencyMs: v })}
          />
          <SliderControl
            label="Hardware Mass Scale"
            value={env.massScale}
            min={0.7}
            max={1.5}
            step={0.05}
            formatValue={(v) => `${v.toFixed(2)}×`}
            onChange={(v) => resetWith({ ...env, massScale: v })}
          />
          <SliderControl
            label="Rail Friction"
            value={env.friction}
            min={0.02}
            max={0.65}
            step={0.03}
            formatValue={(v) => v.toFixed(2)}
            onChange={(v) => resetWith({ ...env, friction: v })}
          />
        </div>
      </div>
    </WidgetContainer>
  );
}
