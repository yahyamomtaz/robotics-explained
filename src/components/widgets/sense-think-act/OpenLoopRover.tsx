"use client";

import { useCallback, useMemo, useState } from "react";
import {
  DEFAULT_ROVER_PARAMS,
  ROVER_START,
  ROVER_TARGET,
  ROVER_TARGET_RADIUS,
  type RoverParams,
  createInitialRoverState,
  distanceToTarget,
  isOnTargetPad,
  stepRover,
} from "@/lib/sim/rover";
import { useSimulationLoop } from "@/lib/hooks/useSimulationLoop";
import {
  PlaybackBar,
  SliderControl,
  ToggleControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 640;
const SVG_H = 260;
const WORLD_X_MIN = 0;
const WORLD_X_MAX = 10;
const WORLD_Y_MIN = -2.2;
const WORLD_Y_MAX = 2.2;

function toSvgX(x: number): number {
  return ((x - WORLD_X_MIN) / (WORLD_X_MAX - WORLD_X_MIN)) * SVG_W;
}

function toSvgY(y: number): number {
  return SVG_H - ((y - WORLD_Y_MIN) / (WORLD_Y_MAX - WORLD_Y_MIN)) * SVG_H;
}

export default function OpenLoopRover() {
  const [params, setParams] = useState<RoverParams>(DEFAULT_ROVER_PARAMS);
  const [state, setState] = useState(createInitialRoverState);
  const [running, setRunning] = useState(false);

  const handleReset = useCallback(() => {
    setRunning(false);
    setState(createInitialRoverState());
  }, []);

  const updateParam = useCallback(
    <K extends keyof RoverParams>(key: K, value: RoverParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
      setRunning(false);
      setState(createInitialRoverState());
    },
    []
  );

  const handleToggleRun = useCallback(() => {
    if (state.done) {
      setState(createInitialRoverState());
      setRunning(true);
      return;
    }
    setRunning((prev) => !prev);
  }, [state.done]);

  useSimulationLoop({
    running: running && !state.done,
    fixedDt: 1 / 60,
    onStep: (dt) => {
      setState((prev) => {
        const next = stepRover(prev, params, dt);
        if (next.done) {
          setRunning(false);
        }
        return next;
      });
    },
  });

  const trailPoints = useMemo(
    () =>
      state.trail
        .map((p) => `${toSvgX(p.x).toFixed(1)},${toSvgY(p.y).toFixed(1)}`)
        .join(" "),
    [state.trail]
  );

  const dist = distanceToTarget(state);
  const onPad = isOnTargetPad(state);
  const padRadiusPx =
    (ROVER_TARGET_RADIUS / (WORLD_X_MAX - WORLD_X_MIN)) * SVG_W;

  const statusBadge = state.done
    ? onPad
      ? { label: "Parked on pad", cls: "bg-success/10 text-success" }
      : { label: `Missed by ${dist.toFixed(2)} m`, cls: "bg-error/10 text-error" }
    : running
      ? { label: "Driving…", cls: "bg-accent/10 text-accent-dark" }
      : { label: "Ready", cls: "bg-surface text-muted ring-1 ring-inset ring-border" };

  return (
    <WidgetContainer
      title="Open-Loop Rover vs. Real Floor"
      description="Drive a 2D rover 7.0 meters onto the landing pad. Compare a timed open-loop script against closed-loop feedback."
      prompt="Tap Run in Ideal Mode first—the rover parks cleanly. Then toggle Real Floor on and run the exact same command again. Finally, enable Close the Loop to see feedback recover on the same floor."
      onReset={() => {
        setParams(DEFAULT_ROVER_PARAMS);
        setState(createInitialRoverState());
        setRunning(false);
      }}
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge.cls}`}
        >
          {statusBadge.label}
        </span>
      }
    >
      <div className="space-y-4">
        <PlaybackBar
          running={running}
          onToggleRun={handleToggleRun}
          onReset={handleReset}
          runLabel={state.done ? "Run again" : "Run"}
          statusText={`t = ${state.t.toFixed(2)} s · pos = (${state.x.toFixed(2)}, ${state.y.toFixed(2)}) m`}
        />

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="2D rover arena showing rover path and target landing pad"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((gx) => (
              <g key={gx}>
                <line
                  x1={toSvgX(gx)}
                  y1={0}
                  x2={toSvgX(gx)}
                  y2={SVG_H}
                  stroke="#1e293b"
                  strokeWidth={1}
                />
                <text
                  x={toSvgX(gx) + 3}
                  y={SVG_H - 6}
                  fontSize={10}
                  fill="#64748b"
                >
                  {gx}m
                </text>
              </g>
            ))}
            <line
              x1={0}
              y1={toSvgY(0)}
              x2={SVG_W}
              y2={toSvgY(0)}
              stroke="#334155"
              strokeWidth={1}
              strokeDasharray="4 4"
            />

            {params.realFloor && (
              <g>
                <rect
                  x={toSvgX(2.7)}
                  y={0}
                  width={toSvgX(3.35) - toSvgX(2.7)}
                  height={SVG_H}
                  fill="#f59e0b"
                  opacity={0.14}
                />
                <text
                  x={toSvgX(3.02)}
                  y={16}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill="#fbbf24"
                >
                  Floor seam
                </text>
              </g>
            )}

            <circle
              cx={toSvgX(ROVER_START.x)}
              cy={toSvgY(ROVER_START.y)}
              r={4}
              fill="#6b7280"
            />
            <text
              x={toSvgX(ROVER_START.x)}
              y={toSvgY(ROVER_START.y) - 10}
              textAnchor="middle"
              fontSize={10}
              fill="#6b7280"
            >
              Start
            </text>

            <circle
              cx={toSvgX(ROVER_TARGET.x)}
              cy={toSvgY(ROVER_TARGET.y)}
              r={padRadiusPx}
              fill={onPad && state.done ? "#10b981" : "#3b82f6"}
              fillOpacity={0.14}
              stroke={onPad && state.done ? "#34d399" : "#60a5fa"}
              strokeWidth={1.75}
              strokeDasharray="5 3"
            />
            <circle
              cx={toSvgX(ROVER_TARGET.x)}
              cy={toSvgY(ROVER_TARGET.y)}
              r={3}
              fill={onPad && state.done ? "#34d399" : "#60a5fa"}
            />
            <text
              x={toSvgX(ROVER_TARGET.x)}
              y={toSvgY(ROVER_TARGET.y) - padRadiusPx - 6}
              textAnchor="middle"
              fontSize={11}
              fontWeight={600}
              fill="#93c5fd"
            >
              Target (7.8 m)
            </text>

            {state.trail.length > 1 && (
              <polyline
                points={trailPoints}
                fill="none"
                stroke={params.closedLoop ? "#10b981" : "#3b82f6"}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            <g
              transform={`translate(${toSvgX(state.x)}, ${toSvgY(state.y)}) rotate(${(-state.theta * 180) / Math.PI})`}
            >
              <rect
                x={-14}
                y={-10}
                width={28}
                height={20}
                rx={4}
                fill="#e6ebf5"
              />
              <rect x={-10} y={-13} width={16} height={3} rx={1} fill="#94a3b8" />
              <rect x={-10} y={10} width={16} height={3} rx={1} fill="#94a3b8" />
              <polygon points="10,-5 17,0 10,5" fill="#3b82f6" />
            </g>
          </svg>
        </div>

        <div className="rounded-lg border border-border bg-surface px-3.5 py-2 font-mono text-xs text-foreground">
          {params.closedLoop ? (
            <span>
              <span className="font-semibold text-accent-dark">while</span>{" "}
              (distanceToTarget &gt; 0.12) {"{"} steerToward(target); speed ={" "}
              {params.speed.toFixed(1)} m/s; {"}"}
            </span>
          ) : (
            <span>
              moveForward(speed ={" "}
              <span className="font-semibold text-accent-dark">
                {params.speed.toFixed(1)}
              </span>{" "}
              m/s, duration ={" "}
              <span className="font-semibold text-accent-dark">
                {params.duration.toFixed(1)}
              </span>{" "}
              s);{" "}
              <span className="text-muted">
                {"//"} predicted: {(params.speed * params.duration).toFixed(2)} m
              </span>
            </span>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <ToggleControl
            label="Real Floor Disturbances"
            description="Adds right-wheel lag, surface slip, and a floor seam"
            checked={params.realFloor}
            onChange={(val) => updateParam("realFloor", val)}
          />
          <ToggleControl
            label="Close the Loop (Feedback)"
            description="Measure live pose and steer toward the target pad"
            checked={params.closedLoop}
            onChange={(val) => updateParam("closedLoop", val)}
          />
        </div>

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Commanded Speed"
            value={params.speed}
            min={0.5}
            max={3.5}
            step={0.1}
            formatValue={(v) => `${v.toFixed(1)} m/s`}
            onChange={(v) => updateParam("speed", v)}
          />
          <SliderControl
            label="Open-Loop Duration"
            value={params.duration}
            min={0.5}
            max={6.0}
            step={0.1}
            formatValue={(v) => `${v.toFixed(1)} s`}
            disabled={params.closedLoop}
            onChange={(v) => updateParam("duration", v)}
          />
          {params.realFloor && (
            <>
              <SliderControl
                label="Right-Motor Lag"
                value={params.motorMismatch}
                min={0}
                max={0.1}
                step={0.005}
                formatValue={(v) => `${(v * 100).toFixed(1)}%`}
                onChange={(v) => updateParam("motorMismatch", v)}
              />
              <SliderControl
                label="Wheel Slip"
                value={params.wheelSlip}
                min={0}
                max={0.22}
                step={0.01}
                formatValue={(v) => `${(v * 100).toFixed(0)}%`}
                onChange={(v) => updateParam("wheelSlip", v)}
              />
            </>
          )}
        </div>
      </div>
    </WidgetContainer>
  );
}
