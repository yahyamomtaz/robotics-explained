"use client";

import { useMemo, useState } from "react";
import {
  DEFAULT_NOISE_VS_BIAS_PARAMS,
  type NoiseVsBiasParams,
  simulateNoiseVsBias,
} from "@/lib/sim/sensors";
import {
  SliderControl,
  ToggleControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 580;
const SVG_H = 230;
const PAD_L = 38;
const PAD_R = 16;
const PAD_T = 16;
const PAD_B = 26;
const T_MAX = 12;
const Y_MIN = -1.2;
const Y_MAX = 8.2;

function mapX(t: number): number {
  return PAD_L + (t / T_MAX) * (SVG_W - PAD_L - PAD_R);
}

function mapY(y: number): number {
  const innerH = SVG_H - PAD_T - PAD_B;
  return PAD_T + innerH - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * innerH;
}

export default function NoiseVsBiasLab() {
  const [params, setParams] = useState<NoiseVsBiasParams>(
    DEFAULT_NOISE_VS_BIAS_PARAMS
  );
  const [showRaw, setShowRaw] = useState(true);
  const [showSmoothed, setShowSmoothed] = useState(true);
  const [showEncoder, setShowEncoder] = useState(true);

  const sim = useMemo(() => simulateNoiseVsBias(params), [params]);

  const { truthPts, smoothPts, encoderPts } = useMemo(() => {
    const toPolyline = (getVal: (s: (typeof sim.series)[number]) => number) =>
      sim.series
        .map((s) => `${mapX(s.t).toFixed(1)},${mapY(getVal(s)).toFixed(1)}`)
        .join(" ");

    return {
      truthPts: toPolyline((s) => s.truth),
      smoothPts: toPolyline((s) => s.beaconSmoothed),
      encoderPts: toPolyline((s) => s.encoderIntegrated),
    };
  }, [sim]);

  return (
    <WidgetContainer
      title="Noise vs. Bias & Moving-Average Lag"
      description="Compare a noisy-but-unbiased position beacon, a moving-average smoother, and a smooth-but-drifting integrated velocity encoder."
      prompt="Drag Moving-Average Window up to 20 samples—the purple line gets silky smooth, yet falls badly behind the sharp turn at t = 5.5 s. Notice how the amber encoder tracks turns crisply while drifting steadily upward."
      onReset={() => {
        setParams(DEFAULT_NOISE_VS_BIAS_PARAMS);
        setShowRaw(true);
        setShowSmoothed(true);
        setShowEncoder(true);
      }}
    >
      <div className="space-y-4">
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="Time series comparing ground truth, raw beacon noise, moving-average lag, and encoder drift"
          >
            {[0, 2, 4, 6, 8].map((gy) => (
              <g key={gy}>
                <line
                  x1={PAD_L}
                  y1={mapY(gy)}
                  x2={SVG_W - PAD_R}
                  y2={mapY(gy)}
                  stroke="#1e293b"
                  strokeWidth={1}
                />
                <text
                  x={PAD_L - 5}
                  y={mapY(gy) + 3}
                  textAnchor="end"
                  fontSize={10}
                  fill="#94a3b8"
                >
                  {gy}m
                </text>
              </g>
            ))}

            <line
              x1={PAD_L}
              y1={PAD_T}
              x2={PAD_L}
              y2={SVG_H - PAD_B}
              stroke="#334155"
            />
            <line
              x1={PAD_L}
              y1={SVG_H - PAD_B}
              x2={SVG_W - PAD_R}
              y2={SVG_H - PAD_B}
              stroke="#334155"
            />

            {/* Raw beacon dots */}
            {showRaw &&
              sim.series.map((s, idx) => (
                <circle
                  key={idx}
                  cx={mapX(s.t)}
                  cy={mapY(s.beaconRaw)}
                  r={2.2}
                  fill="#3b82f6"
                  fillOpacity={0.55}
                />
              ))}

            {/* Integrated velocity encoder */}
            {showEncoder && (
              <polyline
                points={encoderPts}
                fill="none"
                stroke="#f59e0b"
                strokeWidth={2}
              />
            )}

            {/* Moving-average smoothed beacon */}
            {showSmoothed && (
              <polyline
                points={smoothPts}
                fill="none"
                stroke="#8b5cf6"
                strokeWidth={2.25}
              />
            )}

            {/* Ground truth */}
            <polyline
              points={truthPts}
              fill="none"
              stroke="#e6ebf5"
              strokeWidth={2}
              strokeDasharray="5 3"
            />

            <text
              x={SVG_W - PAD_R}
              y={SVG_H - 6}
              textAnchor="end"
              fontSize={10}
              fill="#94a3b8"
            >
              Time (0 – 12 s)
            </text>
          </svg>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-surface p-3 text-center">
          <div>
            <div className="text-[11px] font-medium text-muted">
              Raw Beacon RMSE
            </div>
            <div className="font-mono text-xs font-semibold text-accent-dark">
              {sim.rawBeaconRmse.toFixed(2)} m
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">
              Smoothed RMSE
            </div>
            <div className="font-mono text-xs font-semibold text-[#c4b5fd]">
              {sim.smoothedBeaconRmse.toFixed(2)} m
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">
              Encoder End Drift
            </div>
            <div className="font-mono text-xs font-semibold text-[#fcd34d]">
              {sim.encoderFinalDrift.toFixed(2)} m
            </div>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          <ToggleControl
            label="Raw Beacon"
            description="Blue dots"
            checked={showRaw}
            onChange={setShowRaw}
          />
          <ToggleControl
            label="Moving Avg"
            description="Purple curve"
            checked={showSmoothed}
            onChange={setShowSmoothed}
          />
          <ToggleControl
            label="Encoder"
            description="Amber curve"
            checked={showEncoder}
            onChange={setShowEncoder}
          />
        </div>

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Beacon Noise (σ)"
            value={params.beaconNoiseStd}
            min={0.05}
            max={1.2}
            step={0.05}
            formatValue={(v) => `±${v.toFixed(2)} m`}
            onChange={(v) => setParams((p) => ({ ...p, beaconNoiseStd: v }))}
          />
          <SliderControl
            label="Moving-Avg Window"
            value={params.movingAvgWindow}
            min={1}
            max={25}
            step={1}
            formatValue={(v) => `${v} samples (${(v * 0.1).toFixed(1)} s)`}
            onChange={(v) => setParams((p) => ({ ...p, movingAvgWindow: v }))}
          />
          <SliderControl
            label="Encoder Vel Bias"
            value={params.encoderBias}
            min={-0.3}
            max={0.3}
            step={0.02}
            formatValue={(v) => `${v >= 0 ? "+" : ""}${v.toFixed(2)} m/s`}
            onChange={(v) => setParams((p) => ({ ...p, encoderBias: v }))}
          />
        </div>
      </div>
    </WidgetContainer>
  );
}
