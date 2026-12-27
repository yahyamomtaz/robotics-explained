"use client";

import { useCallback, useMemo, useState } from "react";
import {
  DEFAULT_PID_DRONE_PARAMS,
  DRONE_MAX_Y,
  DRONE_MIN_Y,
  type PidDroneParams,
  createInitialPidDroneState,
  stepPidDrone,
} from "@/lib/sim/pidDrone";
import { useSimulationLoop } from "@/lib/hooks/useSimulationLoop";
import {
  PlaybackBar,
  SliderControl,
  ToggleControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const PLOT_W = 540;
const PLOT_H = 190;
const SIM_END_T = 7.5;

const BASE_WINDUP_PARAMS: PidDroneParams = {
  ...DEFAULT_PID_DRONE_PARAMS,
  kp: 12,
  ki: 6.5,
  kd: 6.0,
  maxThrust: 22.0,
  pinDuration: 2.2,
  pinCeilingY: 1.1,
  antiWindup: false,
};

function mapY(y: number): number {
  const padT = 16;
  const padB = 22;
  const innerH = PLOT_H - padT - padB;
  return padT + innerH - ((y - DRONE_MIN_Y) / (DRONE_MAX_Y - DRONE_MIN_Y)) * innerH;
}

export default function WindupTrap() {
  const [params, setParams] = useState<PidDroneParams>(BASE_WINDUP_PARAMS);
  const [state, setState] = useState(() =>
    createInitialPidDroneState(BASE_WINDUP_PARAMS)
  );
  const [running, setRunning] = useState(false);

  const resetWith = useCallback((next: PidDroneParams, autoRun = true) => {
    setParams(next);
    setState(createInitialPidDroneState(next));
    setRunning(autoRun);
  }, []);

  const handleToggleRun = useCallback(() => {
    if (state.t >= SIM_END_T) {
      setState(createInitialPidDroneState(params));
      setRunning(true);
      return;
    }
    setRunning((r) => !r);
  }, [state.t, params]);

  useSimulationLoop({
    running: running && state.t < SIM_END_T,
    fixedDt: 1 / 60,
    onStep: (dt) => {
      setState((prev) => {
        const next = stepPidDrone(prev, params, dt);
        if (next.t >= SIM_END_T) {
          setRunning(false);
        }
        return next;
      });
    },
  });

  const { altPoints, pinEndX } = useMemo(() => {
    const padL = 36;
    const padR = 16;
    const innerW = PLOT_W - padL - padR;
    const mapX = (t: number) => padL + (Math.min(t, SIM_END_T) / SIM_END_T) * innerW;

    const pts = state.history
      .map((s) => `${mapX(s.t).toFixed(1)},${mapY(s.y).toFixed(1)}`)
      .join(" ");

    return {
      altPoints: pts,
      pinEndX: mapX(params.pinDuration),
    };
  }, [state.history, params.pinDuration]);

  const integralFillPct = Math.min(100, (Math.max(0, state.iTerm) / 36) * 100);

  return (
    <WidgetContainer
      title="Integrator Windup & Anti-Windup Clamping"
      description="The drone is physically pinned at 1.1 m for the first 2.2 seconds while motors saturate at 22 N. Watch what happens to the accumulated I term when the clamp releases."
      prompt="Tap Run with Anti-Windup OFF and watch the integral bar grow while the drone is pinned. Once released, it shoots past 4.5 m. Toggle Anti-Windup Clamping ON and run again."
      onReset={() => resetWith(BASE_WINDUP_PARAMS, false)}
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
            state.maxY > 4.2
              ? "bg-error/10 text-error"
              : state.t > params.pinDuration + 1
                ? "bg-success/10 text-success"
                : "bg-surface text-muted ring-1 ring-inset ring-border"
          }`}
        >
          Peak: {state.maxY.toFixed(2)} m
        </span>
      }
    >
      <div className="space-y-4">
        <PlaybackBar
          running={running}
          onToggleRun={handleToggleRun}
          onReset={() => resetWith(params, false)}
          runLabel={state.t >= SIM_END_T ? "Run again" : "Run"}
          statusText={
            state.pinned
              ? `Pinned under barrier (${state.t.toFixed(1)} / ${params.pinDuration.toFixed(1)} s)`
              : `t = ${state.t.toFixed(2)} s · y = ${state.y.toFixed(2)} m`
          }
        />

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${PLOT_W} ${PLOT_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="Altitude trajectory showing integrator windup overshoot after pin release"
          >
            {/* Shaded pinned interval */}
            <rect
              x={36}
              y={14}
              width={Math.max(0, pinEndX - 36)}
              height={PLOT_H - 36}
              fill="#f59e0b"
              opacity={0.14}
            />
            <line
              x1={36}
              y1={mapY(params.pinCeilingY)}
              x2={pinEndX}
              y2={mapY(params.pinCeilingY)}
              stroke="#fbbf24"
              strokeWidth={2.5}
            />
            <text
              x={(36 + pinEndX) / 2}
              y={28}
              textAnchor="middle"
              fontSize={10}
              fontWeight={600}
              fill="#fcd34d"
            >
              Pinned (motors saturated)
            </text>

            {/* Target line */}
            <line
              x1={36}
              y1={mapY(params.targetY)}
              x2={PLOT_W - 16}
              y2={mapY(params.targetY)}
              stroke="#60a5fa"
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
            <text
              x={PLOT_W - 18}
              y={mapY(params.targetY) - 4}
              textAnchor="end"
              fontSize={10}
              fontWeight={600}
              fill="#93c5fd"
            >
              Target 3.0 m
            </text>

            {[0, 1, 2, 3, 4, 5].map((alt) => (
              <text
                key={alt}
                x={30}
                y={mapY(alt) + 3}
                textAnchor="end"
                fontSize={10}
                fill="#94a3b8"
              >
                {alt}m
              </text>
            ))}

            <line
              x1={36}
              y1={14}
              x2={36}
              y2={PLOT_H - 22}
              stroke="#334155"
              strokeWidth={1}
            />
            <line
              x1={36}
              y1={PLOT_H - 22}
              x2={PLOT_W - 16}
              y2={PLOT_H - 22}
              stroke="#334155"
              strokeWidth={1}
            />

            {altPoints && (
              <polyline
                points={altPoints}
                fill="none"
                stroke={params.antiWindup ? "#10b981" : "#ef4444"}
                strokeWidth={2.25}
                strokeLinejoin="round"
              />
            )}
          </svg>
        </div>

        {/* Integral accumulator bar */}
        <div className="rounded-lg border border-border bg-surface p-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-muted">
              Accumulated Integral Term (Ki · ∫e dt)
            </span>
            <span className="font-mono font-semibold text-foreground">
              {state.iTerm.toFixed(1)} N{" "}
              {state.saturated ? "(motor saturated)" : ""}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-border">
            <div
              className={`h-full transition-all duration-75 ${
                params.antiWindup ? "bg-success" : "bg-error"
              }`}
              style={{ width: `${integralFillPct}%` }}
            />
          </div>
        </div>

        <ToggleControl
          label="Anti-Windup Clamping"
          description="Pause integral accumulation whenever the motor is already saturated"
          checked={params.antiWindup}
          onChange={(val) => resetWith({ ...params, antiWindup: val }, true)}
        />

        <SliderControl
          label="Pin Duration"
          value={params.pinDuration}
          min={0.5}
          max={3.5}
          step={0.1}
          formatValue={(v) => `${v.toFixed(1)} s`}
          onChange={(v) => resetWith({ ...params, pinDuration: v }, true)}
        />
      </div>
    </WidgetContainer>
  );
}
