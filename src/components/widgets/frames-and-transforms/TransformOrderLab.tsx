"use client";

import { useMemo, useState } from "react";
import {
  type Mat3,
  type TransformStep,
  composeTransformChain,
  radToDeg,
} from "@/lib/sim/transforms";
import {
  SliderControl,
  ToggleControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 600;
const SVG_H = 300;
const RANGE_X = 4.2;
const RANGE_Y = 2.6;

function toSvgX(x: number): number {
  return SVG_W / 2 + (x / RANGE_X) * (SVG_W / 2 - 20);
}

function toSvgY(y: number): number {
  return SVG_H / 2 - (y / RANGE_Y) * (SVG_H / 2 - 20);
}

function MatrixBox({ label, m }: { label: string; m: Mat3 }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-2.5 text-center">
      <div className="mb-1.5 font-mono text-[11px] font-semibold text-muted">
        {label}
      </div>
      <div className="grid grid-cols-3 gap-x-2 gap-y-0.5 font-mono text-[11px] text-foreground">
        {m.map((v, idx) => (
          <span key={idx}>{Math.abs(v) < 1e-4 ? "0.00" : v.toFixed(2)}</span>
        ))}
      </div>
    </div>
  );
}

export default function TransformOrderLab() {
  const [translateFirst, setTranslateFirst] = useState(true);
  const [dx, setDx] = useState(2.2);
  const [deg, setDeg] = useState(90);
  const [showAlternate, setShowAlternate] = useState(true);

  const primarySteps: TransformStep[] = useMemo(
    () =>
      translateFirst
        ? [
            { id: "t", kind: "translate", dx, dy: 0 },
            { id: "r", kind: "rotate", deg },
          ]
        : [
            { id: "r", kind: "rotate", deg },
            { id: "t", kind: "translate", dx, dy: 0 },
          ],
    [translateFirst, dx, deg]
  );

  const alternateSteps: TransformStep[] = useMemo(
    () => [...primarySteps].reverse(),
    [primarySteps]
  );

  const primary = useMemo(
    () => composeTransformChain(primarySteps),
    [primarySteps]
  );
  const alternate = useMemo(
    () => composeTransformChain(alternateSteps),
    [alternateSteps]
  );

  const p1 = primary.poses[1];
  const pFinal = primary.finalPose;
  const altFinal = alternate.finalPose;

  return (
    <WidgetContainer
      title="Transform Order Lab (SE(2))"
      description="Apply the exact same Translate and Rotate operations in opposite order. Every step happens in the rover's current body frame."
      prompt="Tap Swap Order and watch the final rover pose jump across the plane—even though the two operations are identical. Notice how the translation column of the 3×3 matrix changes."
      onReset={() => {
        setTranslateFirst(true);
        setDx(2.2);
        setDeg(90);
        setShowAlternate(true);
      }}
      headerRight={
        <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground ring-1 ring-inset ring-border">
          ({pFinal.x.toFixed(2)}, {pFinal.y.toFixed(2)}) ·{" "}
          {radToDeg(pFinal.theta).toFixed(0)}°
        </span>
      }
    >
      <div className="space-y-4">
        {/* Order cards + swap button */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground">
            <span className="font-mono text-muted">1.</span>
            <span>
              {translateFirst
                ? `Translate(${dx.toFixed(1)} m)`
                : `Rotate(${deg}°)`}
            </span>
          </div>
          <span className="text-xs text-muted">→</span>
          <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-foreground">
            <span className="font-mono text-muted">2.</span>
            <span>
              {translateFirst
                ? `Rotate(${deg}°)`
                : `Translate(${dx.toFixed(1)} m)`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTranslateFirst((v) => !v)}
            className="ml-auto min-h-8 rounded-md bg-accent px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-dark"
          >
            Swap Order
          </button>
        </div>

        {/* 2D World Plane */}
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="2D coordinate plane showing non-commutativity of translation and rotation"
          >
            {/* Grid */}
            {[-3, -2, -1, 0, 1, 2, 3].map((gx) => (
              <line
                key={`vx-${gx}`}
                x1={toSvgX(gx)}
                y1={0}
                x2={toSvgX(gx)}
                y2={SVG_H}
                stroke={gx === 0 ? "#cbd5e1" : "#e5e7eb"}
                strokeWidth={gx === 0 ? 1.5 : 1}
              />
            ))}
            {[-2, -1, 0, 1, 2].map((gy) => (
              <line
                key={`hy-${gy}`}
                x1={0}
                y1={toSvgY(gy)}
                x2={SVG_W}
                y2={toSvgY(gy)}
                stroke={gy === 0 ? "#cbd5e1" : "#e5e7eb"}
                strokeWidth={gy === 0 ? 1.5 : 1}
              />
            ))}

            {/* World origin label */}
            <text
              x={toSvgX(0) + 6}
              y={toSvgY(0) + 14}
              fontSize={10}
              fill="#6b7280"
              className="font-mono"
            >
              World (0, 0)
            </text>

            {/* Alternate order ghost */}
            {showAlternate && (
              <g opacity={0.35}>
                <line
                  x1={toSvgX(0)}
                  y1={toSvgY(0)}
                  x2={toSvgX(altFinal.x)}
                  y2={toSvgY(altFinal.y)}
                  stroke="#f59e0b"
                  strokeWidth={1.75}
                  strokeDasharray="4 3"
                />
                <g
                  transform={`translate(${toSvgX(altFinal.x)}, ${toSvgY(altFinal.y)}) rotate(${-radToDeg(altFinal.theta)})`}
                >
                  <rect
                    x={-13}
                    y={-9}
                    width={26}
                    height={18}
                    rx={3}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeDasharray="3 2"
                  />
                  <polygon points="9,-4 15,0 9,4" fill="#f59e0b" />
                </g>
                <text
                  x={toSvgX(altFinal.x)}
                  y={toSvgY(altFinal.y) + 22}
                  textAnchor="middle"
                  fontSize={9.5}
                  fontWeight={600}
                  fill="#b45309"
                >
                  Swapped order
                </text>
              </g>
            )}

            {/* Step 1 -> Step 2 path */}
            <line
              x1={toSvgX(0)}
              y1={toSvgY(0)}
              x2={toSvgX(p1.x)}
              y2={toSvgY(p1.y)}
              stroke="#3b82f6"
              strokeWidth={2}
              strokeDasharray="5 3"
            />
            <line
              x1={toSvgX(p1.x)}
              y1={toSvgY(p1.y)}
              x2={toSvgX(pFinal.x)}
              y2={toSvgY(pFinal.y)}
              stroke="#3b82f6"
              strokeWidth={2.5}
            />

            {/* Step 1 ghost */}
            <g
              transform={`translate(${toSvgX(p1.x)}, ${toSvgY(p1.y)}) rotate(${-radToDeg(p1.theta)})`}
              opacity={0.4}
            >
              <rect
                x={-12}
                y={-8}
                width={24}
                height={16}
                rx={3}
                fill="#3b82f6"
              />
            </g>

            {/* Final rover with local X (red) and Y (green) axes */}
            <g
              transform={`translate(${toSvgX(pFinal.x)}, ${toSvgY(pFinal.y)}) rotate(${-radToDeg(pFinal.theta)})`}
            >
              <line
                x1={0}
                y1={0}
                x2={32}
                y2={0}
                stroke="#ef4444"
                strokeWidth={2}
              />
              <line
                x1={0}
                y1={0}
                x2={0}
                y2={-32}
                stroke="#10b981"
                strokeWidth={2}
              />
              <rect
                x={-13}
                y={-9}
                width={26}
                height={18}
                rx={4}
                fill="#1a1a2e"
              />
              <polygon points="9,-4 15,0 9,4" fill="#3b82f6" />
            </g>
          </svg>
        </div>

        {/* Live 3x3 Matrix multiplication */}
        <div className="grid gap-2 sm:grid-cols-3">
          <MatrixBox
            label={translateFirst ? "T₁ (Translate)" : "T₁ (Rotate)"}
            m={primary.matrices[1]}
          />
          <MatrixBox
            label={translateFirst ? "T₂ (Rotate)" : "T₂ (Translate)"}
            m={
              translateFirst
                ? [
                    Math.cos((deg * Math.PI) / 180),
                    -Math.sin((deg * Math.PI) / 180),
                    0,
                    Math.sin((deg * Math.PI) / 180),
                    Math.cos((deg * Math.PI) / 180),
                    0,
                    0,
                    0,
                    1,
                  ]
                : [1, 0, dx, 0, 1, 0, 0, 0, 1]
            }
          />
          <MatrixBox label="T₁ · T₂ (Result)" m={primary.finalMatrix} />
        </div>

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Translate Forward (dx)"
            value={dx}
            min={-3}
            max={3}
            step={0.1}
            formatValue={(v) => `${v.toFixed(1)} m`}
            onChange={setDx}
          />
          <SliderControl
            label="Rotate Angle (θ)"
            value={deg}
            min={-180}
            max={180}
            step={5}
            formatValue={(v) => `${v}°`}
            onChange={setDeg}
          />
          <ToggleControl
            label="Show Swapped-Order Ghost"
            description="Overlay where the opposite order lands for direct comparison"
            checked={showAlternate}
            onChange={setShowAlternate}
          />
        </div>
      </div>
    </WidgetContainer>
  );
}
