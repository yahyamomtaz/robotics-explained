"use client";

import { useCallback, useMemo, useState } from "react";
import {
  CORRIDOR_HALF_WIDTH,
  DEFAULT_LOOP_RATE_PARAMS,
  type LoopRateParams,
  TRACK_LENGTH,
  createInitialLoopRateState,
  stepLoopRate,
  trackY,
} from "@/lib/sim/loopRate";
import { useSimulationLoop } from "@/lib/hooks/useSimulationLoop";
import {
  PlaybackBar,
  SliderControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 640;
const SVG_H = 260;
const Y_MIN = -2.6;
const Y_MAX = 2.6;
const PRESET_HZ = [100, 25, 10, 4, 2];

function toSvgX(x: number): number {
  return 24 + (x / TRACK_LENGTH) * (SVG_W - 48);
}

function toSvgY(y: number): number {
  return SVG_H - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * SVG_H;
}

export default function LoopRateExplorer() {
  const [params, setParams] = useState<LoopRateParams>(DEFAULT_LOOP_RATE_PARAMS);
  const [state, setState] = useState(createInitialLoopRateState);
  const [running, setRunning] = useState(false);

  const handleReset = useCallback(() => {
    setRunning(false);
    setState(createInitialLoopRateState());
  }, []);

  const updateParam = useCallback(
    <K extends keyof LoopRateParams>(key: K, value: LoopRateParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
      setState(createInitialLoopRateState());
      setRunning(true);
    },
    []
  );

  const handleToggleRun = useCallback(() => {
    if (state.crashed || state.finished) {
      setState(createInitialLoopRateState());
      setRunning(true);
      return;
    }
    setRunning((prev) => !prev);
  }, [state.crashed, state.finished]);

  useSimulationLoop({
    running: running && !state.crashed && !state.finished,
    fixedDt: 1 / 60,
    onStep: (dt) => {
      setState((prev) => {
        const next = stepLoopRate(prev, params, dt);
        if (next.crashed || next.finished) {
          setRunning(false);
        }
        return next;
      });
    },
  });

  const { centerPoints, corridorPolygon } = useMemo(() => {
    const samples = 120;
    const center: string[] = [];
    const upper: string[] = [];
    const lower: string[] = [];

    for (let i = 0; i <= samples; i += 1) {
      const x = (i / samples) * TRACK_LENGTH;
      const y = trackY(x);
      center.push(`${toSvgX(x).toFixed(1)},${toSvgY(y).toFixed(1)}`);
      upper.push(
        `${toSvgX(x).toFixed(1)},${toSvgY(y + CORRIDOR_HALF_WIDTH).toFixed(1)}`
      );
      lower.unshift(
        `${toSvgX(x).toFixed(1)},${toSvgY(y - CORRIDOR_HALF_WIDTH).toFixed(1)}`
      );
    }

    return {
      centerPoints: center.join(" "),
      corridorPolygon: [...upper, ...lower].join(" "),
    };
  }, []);

  const trailPoints = useMemo(
    () =>
      state.trail
        .map((p) => `${toSvgX(p.x).toFixed(1)},${toSvgY(p.y).toFixed(1)}`)
        .join(" "),
    [state.trail]
  );

  const visibleSamples = useMemo(() => {
    if (state.samplePoints.length <= 80) return state.samplePoints;
    const stride = Math.ceil(state.samplePoints.length / 80);
    return state.samplePoints.filter((_, idx) => idx % stride === 0);
  }, [state.samplePoints]);

  const periodMs = Math.round(1000 / params.controlHz);
  const badge = state.crashed
    ? { label: "Crashed off track", cls: "bg-error/10 text-error" }
    : state.finished
      ? { label: "Track completed", cls: "bg-success/10 text-success" }
      : running
        ? { label: `${params.controlHz} Hz active`, cls: "bg-accent/10 text-accent-dark" }
        : { label: "Ready", cls: "bg-surface text-muted ring-1 ring-inset ring-border" };

  return (
    <WidgetContainer
      title="Control Loop Frequency Explorer"
      description="The exact same steering controller runs on continuous physics. Only the software tick rate (Hz) changes—amber dots mark where the robot actually samples its sensors."
      prompt="Tap 100 Hz to watch smooth tracking, then drop to 4 Hz to see weaving and 2 Hz to crash off the road. Notice how holding an outdated steering command between sparse amber dots throws the robot into the wall."
      onReset={() => {
        setParams(DEFAULT_LOOP_RATE_PARAMS);
        setState(createInitialLoopRateState());
        setRunning(false);
      }}
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
        >
          {badge.label}
        </span>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PlaybackBar
            running={running}
            onToggleRun={handleToggleRun}
            onReset={handleReset}
            runLabel={state.crashed || state.finished ? "Run again" : "Run"}
          />
          <div className="flex flex-wrap gap-1.5">
            {PRESET_HZ.map((hz) => (
              <button
                key={hz}
                type="button"
                onClick={() => updateParam("controlHz", hz)}
                className={`min-h-8 rounded-md border px-2.5 text-xs font-medium transition-colors ${
                  params.controlHz === hz
                    ? "border-accent bg-accent text-white"
                    : "border-border bg-surface text-muted hover:border-foreground/25 hover:text-foreground"
                }`}
              >
                {hz} Hz
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="Curved track corridor showing robot path and discrete control sample points"
          >
            <polygon
              points={corridorPolygon}
              fill="#1e293b"
              opacity={0.75}
              stroke="#334155"
              strokeWidth={1}
            />

            <polyline
              points={centerPoints}
              fill="none"
              stroke="#60a5fa"
              strokeWidth={1.75}
              strokeDasharray="6 4"
            />

            <line
              x1={toSvgX(TRACK_LENGTH)}
              y1={16}
              x2={toSvgX(TRACK_LENGTH)}
              y2={SVG_H - 16}
              stroke="#60a5fa"
              strokeWidth={1.75}
              strokeDasharray="3 3"
            />
            <text
              x={toSvgX(TRACK_LENGTH) - 4}
              y={14}
              textAnchor="end"
              fontSize={10}
              fontWeight={600}
              fill="#93c5fd"
            >
              Finish
            </text>

            {state.trail.length > 1 && (
              <polyline
                points={trailPoints}
                fill="none"
                stroke={state.crashed ? "#f87171" : "#e6ebf5"}
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            )}

            {visibleSamples.map((pt, idx) => (
              <circle
                key={`${pt.x.toFixed(2)}-${idx}`}
                cx={toSvgX(pt.x)}
                cy={toSvgY(pt.y)}
                r={params.controlHz <= 12 ? 3.5 : 2}
                fill="#fbbf24"
                stroke="#0f141f"
                strokeWidth={0.75}
              />
            ))}

            <g
              transform={`translate(${toSvgX(state.x)}, ${toSvgY(state.y)}) rotate(${(-state.theta * 180) / Math.PI})`}
            >
              <polygon
                points="11,0 -8,-7 -5,0 -8,7"
                fill={state.crashed ? "#f87171" : "#60a5fa"}
                stroke="#0f141f"
                strokeWidth={1}
              />
            </g>
          </svg>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-surface p-3 text-center">
          <div>
            <div className="text-[11px] font-medium text-muted">
              Loop Period (Δt)
            </div>
            <div className="font-mono text-sm font-semibold text-foreground">
              {periodMs} ms
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">
              Control Ticks
            </div>
            <div className="font-mono text-sm font-semibold text-foreground">
              {state.ticksExecuted}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">
              Max Track Error
            </div>
            <div className="font-mono text-sm font-semibold text-foreground">
              {state.maxAbsError.toFixed(2)} m
            </div>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Control Loop Frequency"
            value={params.controlHz}
            min={2}
            max={100}
            step={1}
            formatValue={(v) => `${v} Hz (${Math.round(1000 / v)} ms)`}
            onChange={(v) => updateParam("controlHz", v)}
          />
          <SliderControl
            label="Forward Speed"
            value={params.speed}
            min={1.4}
            max={4.0}
            step={0.1}
            formatValue={(v) => `${v.toFixed(1)} m/s`}
            onChange={(v) => updateParam("speed", v)}
          />
        </div>
      </div>
    </WidgetContainer>
  );
}
