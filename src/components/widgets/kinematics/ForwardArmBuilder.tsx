"use client";

import { useMemo, useState } from "react";
import { type Point2D, forwardKinematics } from "@/lib/sim/kinematics";
import { degToRad, radToDeg } from "@/lib/sim/transforms";
import {
  SliderControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 540;
const SVG_H = 300;
const CX = SVG_W / 2;
const CY = SVG_H / 2 + 24;
const SCALE = 42;
const LENGTHS = [1.35, 1.05, 0.75] as const;

function toSvg(p: Point2D): { x: number; y: number } {
  return { x: CX + p.x * SCALE, y: CY - p.y * SCALE };
}

export default function ForwardArmBuilder() {
  const [a1, setA1] = useState(35);
  const [a2, setA2] = useState(40);
  const [a3, setA3] = useState(-30);
  const [trail, setTrail] = useState<Point2D[]>([]);

  const fk = useMemo(
    () => forwardKinematics([degToRad(a1), degToRad(a2), degToRad(a3)], LENGTHS),
    [a1, a2, a3]
  );

  const pushPoint = (nextA1: number, nextA2: number, nextA3: number) => {
    const nextFk = forwardKinematics(
      [degToRad(nextA1), degToRad(nextA2), degToRad(nextA3)],
      LENGTHS
    );
    setTrail((prev) => [...prev.slice(-140), nextFk.endEffector]);
  };

  const maxReach = LENGTHS[0] + LENGTHS[1] + LENGTHS[2];
  const jointsSvg = fk.joints.map(toSvg);
  const trailPts = trail
    .map((p) => {
      const s = toSvg(p);
      return `${s.x.toFixed(1)},${s.y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <WidgetContainer
      title="Forward Kinematics Arm Builder"
      description="Slide the three joint angles to chain transforms from the base to the end-effector. Forward kinematics always maps angles to one unique hand pose."
      prompt="Sweep Joint 1, 2, and 3 to trace the reachable workspace envelope. Notice how rotating Joint 1 swings the entire downstream arm rigidly."
      onReset={() => {
        setA1(35);
        setA2(40);
        setA3(-30);
        setTrail([]);
      }}
      headerRight={
        <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground ring-1 ring-inset ring-border">
          Hand ({fk.endEffector.x.toFixed(2)}, {fk.endEffector.y.toFixed(2)}) m
        </span>
      }
    >
      <div className="space-y-4">
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="3-link planar robot arm showing forward kinematics and reachable workspace"
          >
            {/* Reachable outer boundary */}
            <circle
              cx={CX}
              cy={CY}
              r={maxReach * SCALE}
              fill="#3b82f6"
              fillOpacity={0.08}
              stroke="#3b82f6"
              strokeOpacity={0.35}
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
            {/* Origin axes */}
            <line x1={20} y1={CY} x2={SVG_W - 20} y2={CY} stroke="#1e293b" strokeWidth={1} />
            <line x1={CX} y1={16} x2={CX} y2={SVG_H - 16} stroke="#1e293b" strokeWidth={1} />

            {/* Traced hand trail */}
            {trail.length > 1 && (
              <polyline
                points={trailPts}
                fill="none"
                stroke="#3b82f6"
                strokeOpacity={0.45}
                strokeWidth={2}
                strokeLinecap="round"
              />
            )}

            {/* Arm links */}
            {jointsSvg.slice(0, -1).map((start, idx) => {
              const end = jointsSvg[idx + 1];
              const widths = [8, 6.5, 5];
              const colors = ["#e6ebf5", "#60a5fa", "#a78bfa"];
              return (
                <line
                  key={idx}
                  x1={start.x}
                  y1={start.y}
                  x2={end.x}
                  y2={end.y}
                  stroke={colors[idx]}
                  strokeWidth={widths[idx]}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Joints */}
            {jointsSvg.map((j, idx) => (
              <circle
                key={`j-${idx}`}
                cx={j.x}
                cy={j.y}
                r={idx === 0 ? 7 : idx === jointsSvg.length - 1 ? 5.5 : 5}
                fill={idx === jointsSvg.length - 1 ? "#34d399" : "#0f141f"}
                stroke="#e6ebf5"
                strokeWidth={2}
              />
            ))}

            <text
              x={14}
              y={20}
              fontSize={10}
              fill="#94a3b8"
              className="font-mono"
            >
              Max reach: {maxReach.toFixed(2)} m · End heading:{" "}
              {radToDeg(fk.endTheta).toFixed(0)}°
            </text>
          </svg>
        </div>

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Joint 1 (θ₁, base)"
            value={a1}
            min={-180}
            max={180}
            step={2}
            formatValue={(v) => `${v}°`}
            onChange={(v) => {
              setA1(v);
              pushPoint(v, a2, a3);
            }}
          />
          <SliderControl
            label="Joint 2 (θ₂, elbow)"
            value={a2}
            min={-150}
            max={150}
            step={2}
            formatValue={(v) => `${v}°`}
            onChange={(v) => {
              setA2(v);
              pushPoint(a1, v, a3);
            }}
          />
          <SliderControl
            label="Joint 3 (θ₃, wrist)"
            value={a3}
            min={-150}
            max={150}
            step={2}
            formatValue={(v) => `${v}°`}
            onChange={(v) => {
              setA3(v);
              pushPoint(a1, a2, v);
            }}
          />
        </div>
      </div>
    </WidgetContainer>
  );
}
