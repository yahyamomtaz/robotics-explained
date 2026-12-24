"use client";

import { useCallback, useMemo, useState } from "react";
import {
  DEFAULT_SQUARE_ODOM_PARAMS,
  type SquareOdomParams,
  accelerometerBiasDrift,
  simulateSquareOdometry,
} from "@/lib/sim/sensors";
import { useSimulationLoop } from "@/lib/hooks/useSimulationLoop";
import {
  PlaybackBar,
  SliderControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 540;
const SVG_H = 310;
const X_MIN = -2.2;
const X_MAX = 6.4;
const Y_MIN = -1.6;
const Y_MAX = 5.8;

function toSvgX(x: number): number {
  return ((x - X_MIN) / (X_MAX - X_MIN)) * SVG_W;
}

function toSvgY(y: number): number {
  return SVG_H - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * SVG_H;
}

export default function DeadReckoningDrift() {
  const [params, setParams] = useState<SquareOdomParams>(
    DEFAULT_SQUARE_ODOM_PARAMS
  );
  const [progress, setProgress] = useState(1); // 0..1 fraction of loop shown
  const [running, setRunning] = useState(false);

  const sim = useMemo(() => simulateSquareOdometry(params), [params]);

  const updateParam = useCallback(
    <K extends keyof SquareOdomParams>(key: K, value: SquareOdomParams[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
      setProgress(1);
      setRunning(false);
    },
    []
  );

  useSimulationLoop({
    running,
    fixedDt: 1 / 60,
    onStep: (dt) => {
      setProgress((prev) => {
        const next = prev + dt / 4.5;
        if (next >= 1) {
          setRunning(false);
          return 1;
        }
        return next;
      });
    },
  });

  const visibleCount = Math.max(
    2,
    Math.round(progress * sim.truePath.length)
  );
  const trueSlice = sim.truePath.slice(0, visibleCount);
  const odomSlice = sim.odomPath.slice(0, visibleCount);

  const truePts = trueSlice
    .map((p) => `${toSvgX(p.x).toFixed(1)},${toSvgY(p.y).toFixed(1)}`)
    .join(" ");
  const odomPts = odomSlice
    .map((p) => `${toSvgX(p.x).toFixed(1)},${toSvgY(p.y).toFixed(1)}`)
    .join(" ");

  const curTrue = trueSlice[trueSlice.length - 1];
  const curOdom = odomSlice[odomSlice.length - 1];
  const curErr = Math.hypot(curOdom.x - curTrue.x, curOdom.y - curTrue.y);
  const accel60s = accelerometerBiasDrift(0.05, 60);

  return (
    <WidgetContainer
      title="Dead Reckoning Drift on a Closed Square Loop"
      description="The rover drives a 4 m × 4 m square and returns cleanly to (0, 0). Compare ground truth (dashed) against integrated wheel + gyro odometry (solid)."
      prompt="Set Gyro Bias to 0°/s and Wheel Scale Error to 0% to see clean tracking—then dial Gyro Bias up to just +2.0°/s. Notice how tiny heading errors compound on every side of the square."
      onReset={() => {
        setParams(DEFAULT_SQUARE_ODOM_PARAMS);
        setProgress(1);
        setRunning(false);
      }}
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
            curErr > 1.0
              ? "bg-error/10 text-error"
              : curErr > 0.35
                ? "bg-warning/10 text-warning"
                : "bg-success/10 text-success"
          }`}
        >
          Drift: {curErr.toFixed(2)} m
        </span>
      }
    >
      <div className="space-y-4">
        <PlaybackBar
          running={running}
          onToggleRun={() => {
            if (progress >= 0.99) {
              setProgress(0.02);
              setRunning(true);
            } else {
              setRunning((r) => !r);
            }
          }}
          onReset={() => {
            setProgress(0.02);
            setRunning(true);
          }}
          runLabel={progress >= 0.99 ? "Replay loop" : "Play"}
          statusText={`True (${curTrue.x.toFixed(1)}, ${curTrue.y.toFixed(1)}) vs. Odom (${curOdom.x.toFixed(1)}, ${curOdom.y.toFixed(1)})`}
        />

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="2D comparison of true square path versus drifting odometry trajectory"
          >
            {[-2, 0, 2, 4, 6].map((gx) => (
              <line
                key={`gx-${gx}`}
                x1={toSvgX(gx)}
                y1={0}
                x2={toSvgX(gx)}
                y2={SVG_H}
                stroke={gx === 0 ? "#334155" : "#1e293b"}
                strokeWidth={1}
              />
            ))}
            {[0, 2, 4].map((gy) => (
              <line
                key={`gy-${gy}`}
                x1={0}
                y1={toSvgY(gy)}
                x2={SVG_W}
                y2={toSvgY(gy)}
                stroke={gy === 0 ? "#334155" : "#1e293b"}
                strokeWidth={1}
              />
            ))}

            {/* Origin marker */}
            <circle
              cx={toSvgX(0)}
              cy={toSvgY(0)}
              r={5}
              fill="#10b981"
              fillOpacity={0.2}
              stroke="#10b981"
              strokeWidth={1.75}
            />
            <text
              x={toSvgX(0) - 8}
              y={toSvgY(0) + 16}
              textAnchor="end"
              fontSize={10}
              fill="#6b7280"
              className="font-mono"
            >
              Start/End (0, 0)
            </text>

            {/* True square path */}
            <polyline
              points={truePts}
              fill="none"
              stroke="#e6ebf5"
              strokeWidth={2}
              strokeDasharray="6 4"
            />

            {/* Drifting odometry path */}
            <polyline
              points={odomPts}
              fill="none"
              stroke="#f87171"
              strokeWidth={2.5}
              strokeLinecap="round"
            />

            {/* Drift vector connecting true pose to odometry belief */}
            <line
              x1={toSvgX(curTrue.x)}
              y1={toSvgY(curTrue.y)}
              x2={toSvgX(curOdom.x)}
              y2={toSvgY(curOdom.y)}
              stroke="#fbbf24"
              strokeWidth={1.75}
              strokeDasharray="3 3"
            />

            <circle cx={toSvgX(curTrue.x)} cy={toSvgY(curTrue.y)} r={5} fill="#e6ebf5" />
            <circle cx={toSvgX(curOdom.x)} cy={toSvgY(curOdom.y)} r={5} fill="#f87171" />

            <g transform="translate(14, 18)" fontSize={10} fontWeight={600}>
              <text x={0} y={0} fill="#e6ebf5">
                --- True path (4m × 4m)
              </text>
              <text x={0} y={16} fill="#f87171">
                — Odometry belief
              </text>
            </g>
          </svg>
        </div>

        <div className="space-y-3 pt-1">
          <SliderControl
            label="IMU Gyro Bias"
            value={params.gyroBiasDegPerSec}
            min={-4}
            max={4}
            step={0.2}
            formatValue={(v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)}°/s`}
            onChange={(v) => updateParam("gyroBiasDegPerSec", v)}
          />
          <SliderControl
            label="Wheel Scale Error"
            value={params.wheelScaleError}
            min={-0.08}
            max={0.08}
            step={0.01}
            formatValue={(v) => `${v >= 0 ? "+" : ""}${Math.round(v * 100)}%`}
            onChange={(v) => updateParam("wheelScaleError", v)}
          />
          <SliderControl
            label="Random Slip Noise"
            value={params.slipNoiseStd}
            min={0}
            max={0.12}
            step={0.01}
            formatValue={(v) => `${v.toFixed(2)} m/s`}
            onChange={(v) => updateParam("slipNoiseStd", v)}
          />
        </div>

        <div className="rounded-lg border border-border bg-surface px-3.5 py-2.5 text-xs text-muted">
          <strong className="text-foreground">Double-integration check:</strong>{" "}
          Even a stationary MEMS accelerometer with a constant{" "}
          <span className="font-mono text-foreground">0.05 m/s²</span> bias
          drifts{" "}
          <span className="font-mono font-semibold text-error">
            {accel60s.toFixed(0)} m
          </span>{" "}
          in 60 seconds (½ · b · t²).
        </div>
      </div>
    </WidgetContainer>
  );
}
