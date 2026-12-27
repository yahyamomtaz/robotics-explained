"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  type GaussianBelief,
  gaussianPdf,
  kalmanPredict,
  kalmanUpdate,
} from "@/lib/sim/kalman";
import { createRng, sampleGaussian } from "@/lib/sim/sensors";
import {
  SliderControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 580;
const SVG_H = 220;
const X_MIN = 0;
const X_MAX = 14;
const PAD_L = 24;
const PAD_R = 24;
const PAD_T = 22;
const PAD_B = 34;

function mapX(x: number): number {
  return PAD_L + ((x - X_MIN) / (X_MAX - X_MIN)) * (SVG_W - PAD_L - PAD_R);
}

function buildGaussianPath(
  mean: number,
  variance: number,
  yScale: number
): string {
  const samples = 140;
  const baseY = SVG_H - PAD_B;
  const pts: string[] = [];
  for (let i = 0; i <= samples; i += 1) {
    const x = X_MIN + (i / samples) * (X_MAX - X_MIN);
    const pdf = gaussianPdf(x, mean, variance);
    const py = baseY - Math.min(SVG_H - PAD_T - PAD_B, pdf * yScale);
    pts.push(`${mapX(x).toFixed(1)},${py.toFixed(1)}`);
  }
  return pts.join(" ");
}

export default function KalmanFusionSandbox() {
  const rngRef = useRef(createRng(2026));
  const [motionStd, setMotionStd] = useState(0.55);
  const [sensorStd, setSensorStd] = useState(0.85);
  const [trueX, setTrueX] = useState(2.5);
  const [belief, setBelief] = useState<GaussianBelief>({
    mean: 2.5,
    variance: 0.36,
  });
  const [prevBelief, setPrevBelief] = useState<GaussianBelief | null>(null);
  const [lastMeasurement, setLastMeasurement] = useState<number | null>(null);
  const [lastGain, setLastGain] = useState<number | null>(null);
  const [lastAction, setLastAction] = useState<"init" | "predict" | "update">(
    "init"
  );

  const handleReset = useCallback(() => {
    rngRef.current = createRng(2026);
    setTrueX(2.5);
    setBelief({ mean: 2.5, variance: 0.36 });
    setPrevBelief(null);
    setLastMeasurement(null);
    setLastGain(null);
    setLastAction("init");
  }, []);

  const handlePredict = useCallback(() => {
    const cmdDx = trueX > 10.5 ? -2.0 : 1.5;
    const actualDx = cmdDx + sampleGaussian(rngRef.current, motionStd);
    const nextTrue = Math.max(0.8, Math.min(13.2, trueX + actualDx));
    const predicted = kalmanPredict(belief, cmdDx, motionStd * motionStd);

    setPrevBelief(belief);
    setTrueX(nextTrue);
    setBelief(predicted);
    setLastMeasurement(null);
    setLastGain(null);
    setLastAction("predict");
  }, [belief, motionStd, trueX]);

  const handleUpdate = useCallback(() => {
    const z = Math.max(
      0.2,
      Math.min(13.8, trueX + sampleGaussian(rngRef.current, sensorStd))
    );
    const res = kalmanUpdate(belief, z, sensorStd * sensorStd);

    setPrevBelief(belief);
    setLastMeasurement(z);
    setBelief(res.belief);
    setLastGain(res.kalmanGain);
    setLastAction("update");
  }, [belief, sensorStd, trueX]);

  const yScale = 165;
  const beliefPath = useMemo(
    () => buildGaussianPath(belief.mean, belief.variance, yScale),
    [belief]
  );
  const prevPath = useMemo(
    () =>
      prevBelief
        ? buildGaussianPath(prevBelief.mean, prevBelief.variance, yScale)
        : null,
    [prevBelief]
  );
  const sensorPath = useMemo(
    () =>
      lastMeasurement !== null
        ? buildGaussianPath(lastMeasurement, sensorStd * sensorStd, yScale)
        : null,
    [lastMeasurement, sensorStd]
  );

  const baseY = SVG_H - PAD_B;
  const beliefArea = `${mapX(X_MIN)},${baseY} ${beliefPath} ${mapX(X_MAX)},${baseY}`;
  const beliefStd = Math.sqrt(belief.variance);

  return (
    <WidgetContainer
      title="1D Kalman Filter: Predict–Update Fusion"
      description="Track a 1D cart with a Gaussian belief N(μ, σ²). Predict steps widen uncertainty; Update steps fuse a noisy beacon reading to shrink uncertainty below either source alone."
      prompt="Tap Predict (Move) twice to watch the bell curve flatten and widen as motion noise builds up. Then tap Update (Read Beacon) and notice that the fused green curve is narrower than both the dashed prior and the amber sensor."
      onReset={handleReset}
      headerRight={
        <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground ring-1 ring-inset ring-border">
          σ = {beliefStd.toFixed(2)} m
          {lastGain !== null ? ` · K = ${lastGain.toFixed(2)}` : ""}
        </span>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePredict}
            className="min-h-9 rounded-md bg-accent px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-dark"
          >
            1. Predict (Move {trueX > 10.5 ? "−2.0 m" : "+1.5 m"})
          </button>
          <button
            type="button"
            onClick={handleUpdate}
            className="min-h-9 rounded-md bg-success px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:opacity-90"
          >
            2. Update (Read Beacon)
          </button>
          <span className="ml-auto font-mono text-xs text-muted">
            {lastAction === "predict"
              ? "Motion added uncertainty (+Q)"
              : lastAction === "update"
                ? `Fused beacon z = ${lastMeasurement?.toFixed(2)} m`
                : "Ready to predict or update"}
          </span>
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="Gaussian probability curves showing Kalman filter predict and update fusion"
          >
            <line
              x1={PAD_L}
              y1={baseY}
              x2={SVG_W - PAD_R}
              y2={baseY}
              stroke="#334155"
              strokeWidth={1.5}
            />
            {[0, 2, 4, 6, 8, 10, 12, 14].map((tick) => (
              <g key={tick}>
                <line
                  x1={mapX(tick)}
                  y1={baseY}
                  x2={mapX(tick)}
                  y2={baseY + 5}
                  stroke="#64748b"
                />
                <text
                  x={mapX(tick)}
                  y={baseY + 18}
                  textAnchor="middle"
                  fontSize={10}
                  fill="#94a3b8"
                >
                  {tick}m
                </text>
              </g>
            ))}

            {/* Previous belief ghost */}
            {prevPath && (
              <polyline
                points={prevPath}
                fill="none"
                stroke="#94a3b8"
                strokeWidth={1.75}
                strokeDasharray="4 3"
              />
            )}

            {/* Sensor likelihood curve */}
            {sensorPath && lastMeasurement !== null && (
              <g>
                <polyline
                  points={sensorPath}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth={2}
                />
                <line
                  x1={mapX(lastMeasurement)}
                  y1={PAD_T + 14}
                  x2={mapX(lastMeasurement)}
                  y2={baseY}
                  stroke="#f59e0b"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
              </g>
            )}

            {/* Active belief distribution */}
            <polygon
              points={beliefArea}
              fill={lastAction === "update" ? "#10b981" : "#3b82f6"}
              fillOpacity={0.14}
            />
            <polyline
              points={beliefPath}
              fill="none"
              stroke={lastAction === "update" ? "#10b981" : "#3b82f6"}
              strokeWidth={2.5}
            />

            {/* True cart position marker */}
            <line
              x1={mapX(trueX)}
              y1={PAD_T}
              x2={mapX(trueX)}
              y2={baseY}
              stroke="#e6ebf5"
              strokeWidth={1.5}
              strokeDasharray="3 2"
            />
            <circle cx={mapX(trueX)} cy={baseY} r={5} fill="#e6ebf5" />

            <g transform="translate(26, 18)" fontSize={10} fontWeight={600}>
              <text x={0} y={0} fill="#e6ebf5">
                ● True ({trueX.toFixed(2)} m)
              </text>
              <text
                x={120}
                y={0}
                fill={lastAction === "update" ? "#34d399" : "#60a5fa"}
              >
                — Belief (μ={belief.mean.toFixed(2)}, σ={beliefStd.toFixed(2)})
              </text>
              {lastMeasurement !== null && (
                <text x={335} y={0} fill="#fbbf24">
                  — Beacon (z={lastMeasurement.toFixed(2)})
                </text>
              )}
            </g>
          </svg>
        </div>

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Motion Noise (σ_Q)"
            value={motionStd}
            min={0.15}
            max={1.4}
            step={0.05}
            formatValue={(v) => `±${v.toFixed(2)} m`}
            onChange={setMotionStd}
          />
          <SliderControl
            label="Beacon Noise (σ_R)"
            value={sensorStd}
            min={0.2}
            max={1.8}
            step={0.05}
            formatValue={(v) => `±${v.toFixed(2)} m`}
            onChange={setSensorStd}
          />
        </div>
      </div>
    </WidgetContainer>
  );
}
