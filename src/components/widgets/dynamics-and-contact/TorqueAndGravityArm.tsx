"use client";

import { useCallback, useState } from "react";
import {
  type ArmDynamicsParams,
  DEFAULT_ARM_DYNAMICS_PARAMS,
  createInitialArmDynamicsState,
  stepArmDynamics,
} from "@/lib/sim/dynamics";
import { useSimulationLoop } from "@/lib/hooks/useSimulationLoop";
import {
  PlaybackBar,
  SliderControl,
  ToggleControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 540;
const SVG_H = 290;
const CX = 175;
const CY = 140;
const SCALE = 105;

function toSvg(x: number, y: number): { x: number; y: number } {
  return { x: CX + x * SCALE, y: CY - y * SCALE };
}

export default function TorqueAndGravityArm() {
  const [params, setParams] = useState<ArmDynamicsParams>(
    DEFAULT_ARM_DYNAMICS_PARAMS
  );
  const [state, setState] = useState(() =>
    createInitialArmDynamicsState(DEFAULT_ARM_DYNAMICS_PARAMS)
  );
  const [running, setRunning] = useState(true);

  const handleReset = useCallback(() => {
    setState(createInitialArmDynamicsState(params));
    setRunning(true);
  }, [params]);

  const updateParam = useCallback(
    <K extends keyof ArmDynamicsParams>(key: K, value: ArmDynamicsParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  useSimulationLoop({
    running,
    fixedDt: 1 / 60,
    onStep: (dt) => {
      setState((prev) => stepArmDynamics(prev, params, dt));
    },
  });

  // Actual joint coordinates
  const j1 = {
    x: params.l1 * Math.cos(state.q1),
    y: params.l1 * Math.sin(state.q1),
  };
  const j2 = {
    x: j1.x + params.l2 * Math.cos(state.q1 + state.q2),
    y: j1.y + params.l2 * Math.sin(state.q1 + state.q2),
  };

  // Target ghost joint coordinates
  const t1 = {
    x: params.l1 * Math.cos(params.targetQ1),
    y: params.l1 * Math.sin(params.targetQ1),
  };
  const t2 = {
    x: t1.x + params.l2 * Math.cos(params.targetQ1 + params.targetQ2),
    y: t1.y + params.l2 * Math.sin(params.targetQ1 + params.targetQ2),
  };

  const p0 = toSvg(0, 0);
  const p1 = toSvg(j1.x, j1.y);
  const p2 = toSvg(j2.x, j2.y);
  const tp1 = toSvg(t1.x, t1.y);
  const tp2 = toSvg(t2.x, t2.y);

  const payloadSize = 10 + params.payloadMass * 4.5;
  const sat1 = Math.abs(state.tau1) >= params.maxTorque - 0.5;
  const tau1Pct = Math.min(100, (Math.abs(state.tau1) / params.maxTorque) * 100);

  return (
    <WidgetContainer
      title="2-Link Arm Dynamics & Gravity Compensation"
      description="A physical 2-link arm with mass, inertia, gravity, and motor torque limits tries to hold the dashed horizontal target posture."
      prompt="With Gravity Compensation OFF, increase Payload Mass to 2.5 kg—pure PD control sags heavily under weight. Toggle Gravity Compensation ON to cancel g(q) directly, then drag Max Torque down to 45 N·m to hit real actuator saturation."
      onReset={() => {
        setParams(DEFAULT_ARM_DYNAMICS_PARAMS);
        setState(createInitialArmDynamicsState(DEFAULT_ARM_DYNAMICS_PARAMS));
        setRunning(true);
      }}
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
            state.tipErrorM < 0.06
              ? "bg-success/10 text-success"
              : sat1
                ? "bg-error/10 text-error"
                : "bg-warning/10 text-warning"
          }`}
        >
          {sat1
            ? `Saturated · Sag ${state.tipErrorM.toFixed(2)} m`
            : `Tip error ${state.tipErrorM.toFixed(2)} m`}
        </span>
      }
    >
      <div className="space-y-4">
        <PlaybackBar
          running={running}
          onToggleRun={() => setRunning((r) => !r)}
          onReset={handleReset}
          statusText={`τ₁ = ${state.tau1.toFixed(1)} N·m (g₁ = ${state.grav1.toFixed(1)} N·m)`}
        />

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="2-link manipulator sagging under payload gravity versus holding target with gravity compensation"
          >
            {/* Gravity indicator */}
            <g transform="translate(24, 24)">
              <line x1={0} y1={0} x2={0} y2={26} stroke="#94a3b8" strokeWidth={1.75} />
              <polygon points="-4,22 4,22 0,30" fill="#94a3b8" />
              <text x={8} y={18} fontSize={10} fill="#94a3b8" className="font-mono">
                g = 9.81 m/s²
              </text>
            </g>

            {/* Target ghost pose */}
            <polyline
              points={`${p0.x},${p0.y} ${tp1.x},${tp1.y} ${tp2.x},${tp2.y}`}
              fill="none"
              stroke="#34d399"
              strokeOpacity={0.45}
              strokeWidth={5}
              strokeDasharray="6 4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle
              cx={tp2.x}
              cy={tp2.y}
              r={8}
              fill="none"
              stroke="#34d399"
              strokeWidth={1.5}
              strokeDasharray="3 2"
            />
            <text
              x={tp2.x + 12}
              y={tp2.y - 6}
              fontSize={10}
              fontWeight={600}
              fill="#34d399"
            >
              Target
            </text>

            {/* Pedestal base */}
            <rect
              x={p0.x - 16}
              y={p0.y}
              width={32}
              height={SVG_H - p0.y}
              fill="#1e293b"
              stroke="#334155"
            />

            {/* Actual arm */}
            <line
              x1={p0.x}
              y1={p0.y}
              x2={p1.x}
              y2={p1.y}
              stroke="#e6ebf5"
              strokeWidth={9}
              strokeLinecap="round"
            />
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="#60a5fa"
              strokeWidth={7}
              strokeLinecap="round"
            />

            {/* Payload weight at tip */}
            {params.payloadMass > 0.05 && (
              <g transform={`translate(${p2.x}, ${p2.y})`}>
                <rect
                  x={-payloadSize / 2}
                  y={-payloadSize / 2}
                  width={payloadSize}
                  height={payloadSize}
                  rx={3}
                  fill="#fbbf24"
                  stroke="#0f141f"
                  strokeWidth={1.5}
                />
                <text
                  x={0}
                  y={payloadSize / 2 + 12}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill="#fcd34d"
                  className="font-mono"
                >
                  {params.payloadMass.toFixed(1)} kg
                </text>
              </g>
            )}

            <circle cx={p0.x} cy={p0.y} r={7} fill="#0f141f" stroke="#e6ebf5" strokeWidth={2} />
            <circle cx={p1.x} cy={p1.y} r={5.5} fill="#0f141f" stroke="#e6ebf5" strokeWidth={2} />
          </svg>
        </div>

        {/* Shoulder torque utilization bar */}
        <div className="rounded-lg border border-border bg-surface p-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-muted">
              Shoulder Torque |τ₁| vs. Motor Limit ({params.maxTorque} N·m)
            </span>
            <span className="font-mono font-semibold text-foreground">
              {Math.abs(state.tau1).toFixed(1)} / {params.maxTorque} N·m
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-border">
            <div
              className={`h-full transition-all duration-75 ${
                sat1 ? "bg-error" : "bg-accent"
              }`}
              style={{ width: `${tau1Pct}%` }}
            />
          </div>
        </div>

        <ToggleControl
          label="Gravity Compensation (+g(q))"
          description="Feedforward exact gravitational torque so PD only handles motion and error"
          checked={params.gravityComp}
          onChange={(val) => updateParam("gravityComp", val)}
        />

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Payload Mass"
            value={params.payloadMass}
            min={0}
            max={3.5}
            step={0.25}
            formatValue={(v) => `${v.toFixed(2)} kg`}
            onChange={(v) => updateParam("payloadMass", v)}
          />
          <SliderControl
            label="Motor Torque Limit"
            value={params.maxTorque}
            min={30}
            max={110}
            step={5}
            formatValue={(v) => `${v} N·m`}
            onChange={(v) => updateParam("maxTorque", v)}
          />
        </div>
      </div>
    </WidgetContainer>
  );
}
