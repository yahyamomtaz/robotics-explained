"use client";

import { useMemo, useState } from "react";
import {
  ROOM_H,
  ROOM_W,
  buildLoopClosureScenario,
  projectScansToWorld,
} from "@/lib/sim/slam";
import {
  SliderControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 560;
const SVG_H = 340;

function toSvgX(x: number): number {
  return 28 + (x / (ROOM_W + 1.4)) * (SVG_W - 56);
}

function toSvgY(y: number): number {
  return SVG_H - 28 - (y / (ROOM_H + 1.4)) * (SVG_H - 56);
}

export default function LoopClosureSnap() {
  const [driftSeverity, setDriftSeverity] = useState(1.1);
  const [relaxBlend, setRelaxBlend] = useState(0); // 0 = raw odometry, 1 = optimized pose graph

  const scenario = useMemo(
    () => buildLoopClosureScenario(driftSeverity, 19),
    [driftSeverity]
  );

  // Interpolate poses smoothly between drifted odometry and optimized pose-graph solution
  const blendedNodes = useMemo(
    () =>
      scenario.odomNodes.map((odomNode, idx) => {
        const optNode = scenario.optimizedNodes[idx];
        const b = relaxBlend;
        return {
          pose: {
            x: odomNode.pose.x + (optNode.pose.x - odomNode.pose.x) * b,
            y: odomNode.pose.y + (optNode.pose.y - odomNode.pose.y) * b,
            theta:
              odomNode.pose.theta +
              (optNode.pose.theta - odomNode.pose.theta) * b,
          },
          localHits: odomNode.localHits,
        };
      }),
    [scenario, relaxBlend]
  );

  const scanPoints = useMemo(
    () => projectScansToWorld(blendedNodes),
    [blendedNodes]
  );

  const pathPts = blendedNodes
    .map(
      (n) => `${toSvgX(n.pose.x).toFixed(1)},${toSvgY(n.pose.y).toFixed(1)}`
    )
    .join(" ");

  const startPose = blendedNodes[0].pose;
  const endPose = blendedNodes[blendedNodes.length - 1].pose;
  const currentGap = Math.hypot(
    endPose.x - startPose.x,
    endPose.y - startPose.y
  );

  return (
    <WidgetContainer
      title="Pose-Graph Loop Closure Snap"
      description="The rover drives one full corridor lap around an island while wheel odometry drifts. Compare raw stitched LiDAR scans against pose-graph optimization."
      prompt="Look at the doubled, skewed walls in Raw Odometry—the start and end poses disagree by over a meter. Tap 'Close Loop & Optimize' (or scrub the relaxation slider) to watch one recognized landmark snap the whole room straight."
      onReset={() => {
        setDriftSeverity(1.1);
        setRelaxBlend(0);
      }}
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
            currentGap < 0.08
              ? "bg-success/10 text-success"
              : "bg-error/10 text-error"
          }`}
        >
          Loop gap: {currentGap.toFixed(2)} m
        </span>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRelaxBlend(0)}
            className={`min-h-8 rounded-md border px-3 text-xs font-medium transition-colors ${
              relaxBlend === 0
                ? "border-error bg-error/15 text-error"
                : "border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            Raw Odometry (Doubled Walls)
          </button>
          <button
            type="button"
            onClick={() => setRelaxBlend(1)}
            className={`min-h-8 rounded-md border px-3 text-xs font-semibold transition-colors ${
              relaxBlend === 1
                ? "border-success bg-success text-slate-950"
                : "border-border bg-surface text-foreground hover:border-foreground/30"
            }`}
          >
            Close Loop &amp; Optimize
          </button>
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="2D SLAM point cloud showing doubled walls before loop closure and crisp walls after pose-graph optimization"
          >
            {/* Projected LiDAR wall points */}
            {scanPoints.map((pt, idx) => (
              <circle
                key={idx}
                cx={toSvgX(pt.x)}
                cy={toSvgY(pt.y)}
                r={1.7}
                fill={relaxBlend > 0.85 ? "#34d399" : "#93c5fd"}
                fillOpacity={0.7}
              />
            ))}

            {/* Pose-graph trajectory */}
            <polyline
              points={pathPts}
              fill="none"
              stroke="#fbbf24"
              strokeWidth={2}
              strokeDasharray="4 3"
            />

            {/* Pose nodes */}
            {blendedNodes.map((n, idx) => (
              <circle
                key={`n-${idx}`}
                cx={toSvgX(n.pose.x)}
                cy={toSvgY(n.pose.y)}
                r={idx === 0 || idx === blendedNodes.length - 1 ? 5.5 : 2.5}
                fill={
                  idx === 0
                    ? "#34d399"
                    : idx === blendedNodes.length - 1
                      ? "#f87171"
                      : "#fbbf24"
                }
              />
            ))}

            {/* Loop closure constraint edge between start and end */}
            {currentGap > 0.05 && (
              <line
                x1={toSvgX(startPose.x)}
                y1={toSvgY(startPose.y)}
                x2={toSvgX(endPose.x)}
                y2={toSvgY(endPose.y)}
                stroke="#f87171"
                strokeWidth={2}
                strokeDasharray="3 2"
              />
            )}

            <g transform="translate(16, 20)" fontSize={10} fontWeight={600}>
              <text x={0} y={0} fill="#34d399">
                ● Start pose (Node 0)
              </text>
              <text x={135} y={0} fill="#f87171">
                ● End pose (Node {blendedNodes.length - 1})
              </text>
            </g>
          </svg>
        </div>

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Pose-Graph Relaxation"
            value={relaxBlend}
            min={0}
            max={1}
            step={0.02}
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={setRelaxBlend}
          />
          <SliderControl
            label="Odometry Drift Severity"
            value={driftSeverity}
            min={0.2}
            max={1.8}
            step={0.1}
            formatValue={(v) => `${v.toFixed(1)}×`}
            onChange={setDriftSeverity}
          />
        </div>
      </div>
    </WidgetContainer>
  );
}
