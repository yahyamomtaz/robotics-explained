"use client";

import { useMemo, useState } from "react";
import {
  type Mat3x3,
  type Vec3,
  applyMat3x3,
  computeEulerGimbal,
  project3DTo2D,
} from "@/lib/sim/orientation3d";
import {
  SliderControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 540;
const SVG_H = 290;
const CX = SVG_W / 2;
const CY = SVG_H / 2 + 8;
const SCALE = 88;

function sampleRingPoints(
  radius: number,
  plane: "xy" | "xz" | "yz",
  transform: Mat3x3 | null
): string {
  const segments = 64;
  const pts: string[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    const c = Math.cos(a) * radius;
    const s = Math.sin(a) * radius;
    let v: Vec3;
    if (plane === "xy") v = { x: c, y: s, z: 0 };
    else if (plane === "xz") v = { x: c, y: 0, z: s };
    else v = { x: 0, y: c, z: s };

    const rotated = transform ? applyMat3x3(transform, v) : v;
    const p = project3DTo2D(rotated, CX, CY, SCALE);
    pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  }
  return pts.join(" ");
}

export default function GimbalLockPreview() {
  const [yaw, setYaw] = useState(20);
  const [pitch, setPitch] = useState(20);
  const [roll, setRoll] = useState(0);

  const gimbal = useMemo(
    () => computeEulerGimbal(yaw, pitch, roll),
    [yaw, pitch, roll]
  );

  const rings = useMemo(() => {
    // Outer yaw ring sits in XY (rotates around Z)
    const yawRing = sampleRingPoints(1.22, "xy", gimbal.rYaw);
    // Middle pitch ring sits in XZ (rotates around yawed Y)
    const pitchRing = sampleRingPoints(1.0, "xz", gimbal.rYawPitch);
    // Inner roll ring sits in YZ (rotates around yawed+pitched X)
    const rollRing = sampleRingPoints(0.78, "yz", gimbal.rTotal);

    const nose = project3DTo2D(
      applyMat3x3(gimbal.rTotal, { x: 0.68, y: 0, z: 0 }),
      CX,
      CY,
      SCALE
    );
    const tail = project3DTo2D(
      applyMat3x3(gimbal.rTotal, { x: -0.45, y: 0, z: 0 }),
      CX,
      CY,
      SCALE
    );
    const leftWing = project3DTo2D(
      applyMat3x3(gimbal.rTotal, { x: -0.2, y: 0.45, z: 0 }),
      CX,
      CY,
      SCALE
    );
    const rightWing = project3DTo2D(
      applyMat3x3(gimbal.rTotal, { x: -0.2, y: -0.45, z: 0 }),
      CX,
      CY,
      SCALE
    );
    const upTip = project3DTo2D(
      applyMat3x3(gimbal.rTotal, { x: 0, y: 0, z: 0.42 }),
      CX,
      CY,
      SCALE
    );
    const origin = project3DTo2D({ x: 0, y: 0, z: 0 }, CX, CY, SCALE);

    // Axis lines for outer yaw (world Z) and inner roll axis
    const yawAxPos = project3DTo2D(
      { x: 0, y: 0, z: 1.4 },
      CX,
      CY,
      SCALE
    );
    const yawAxNeg = project3DTo2D(
      { x: 0, y: 0, z: -1.4 },
      CX,
      CY,
      SCALE
    );
    const rollAxPos = project3DTo2D(
      {
        x: gimbal.rollAxis.x * 1.15,
        y: gimbal.rollAxis.y * 1.15,
        z: gimbal.rollAxis.z * 1.15,
      },
      CX,
      CY,
      SCALE
    );
    const rollAxNeg = project3DTo2D(
      {
        x: -gimbal.rollAxis.x * 1.15,
        y: -gimbal.rollAxis.y * 1.15,
        z: -gimbal.rollAxis.z * 1.15,
      },
      CX,
      CY,
      SCALE
    );

    return {
      yawRing,
      pitchRing,
      rollRing,
      bodyPoly: `${nose.x.toFixed(1)},${nose.y.toFixed(1)} ${leftWing.x.toFixed(1)},${leftWing.y.toFixed(1)} ${tail.x.toFixed(1)},${tail.y.toFixed(1)} ${rightWing.x.toFixed(1)},${rightWing.y.toFixed(1)}`,
      nose,
      upTip,
      origin,
      yawAxPos,
      yawAxNeg,
      rollAxPos,
      rollAxNeg,
    };
  }, [gimbal]);

  const locked = gimbal.lockAlignment > 0.985;
  const alignmentPct = Math.round(gimbal.lockAlignment * 100);

  return (
    <WidgetContainer
      title="3D Euler Gimbal Lock Explorer"
      description="Three nested rings apply Z-Y-X Euler angles (Yaw → Pitch → Roll). Watch what happens to the outer Yaw axis and inner Roll axis as Pitch approaches 90°."
      prompt="Tap 'Trigger Gimbal Lock (Pitch = 90°)', then drag Yaw and Roll back and forth. Both sliders now spin the craft around the exact same vertical axis—you lost an entire rotational degree of freedom."
      onReset={() => {
        setYaw(20);
        setPitch(20);
        setRoll(0);
      }}
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
            locked
              ? "bg-error/10 text-error"
              : alignmentPct > 70
                ? "bg-warning/10 text-warning"
                : "bg-surface text-muted ring-1 ring-inset ring-border"
          }`}
        >
          {locked ? "GIMBAL LOCK (100%)" : `Axis overlap: ${alignmentPct}%`}
        </span>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPitch(90)}
            className="min-h-8 rounded-md bg-accent px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-dark"
          >
            Trigger Gimbal Lock (Pitch = 90°)
          </button>
          <button
            type="button"
            onClick={() => {
              setYaw(20);
              setPitch(20);
              setRoll(0);
            }}
            className="min-h-8 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-foreground/25 hover:text-foreground"
          >
            Level Flight
          </button>
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="3D gimbal rings demonstrating axis alignment during Euler gimbal lock"
          >
            {/* Outer Yaw Axis (World Z) */}
            <line
              x1={rings.yawAxNeg.x}
              y1={rings.yawAxNeg.y}
              x2={rings.yawAxPos.x}
              y2={rings.yawAxPos.y}
              stroke="#3b82f6"
              strokeWidth={1.5}
              strokeDasharray="4 3"
              opacity={0.7}
            />

            {/* Inner Roll Axis */}
            <line
              x1={rings.rollAxNeg.x}
              y1={rings.rollAxNeg.y}
              x2={rings.rollAxPos.x}
              y2={rings.rollAxPos.y}
              stroke={locked ? "#ef4444" : "#f59e0b"}
              strokeWidth={locked ? 2.5 : 1.75}
              strokeDasharray="3 3"
            />

            {/* Gimbal rings */}
            <polyline
              points={rings.yawRing}
              fill="none"
              stroke="#3b82f6"
              strokeWidth={2.25}
            />
            <polyline
              points={rings.pitchRing}
              fill="none"
              stroke="#8b5cf6"
              strokeWidth={2.25}
            />
            <polyline
              points={rings.rollRing}
              fill="none"
              stroke={locked ? "#ef4444" : "#f59e0b"}
              strokeWidth={2.25}
            />

            {/* Aircraft/camera body */}
            <polygon
              points={rings.bodyPoly}
              fill="#e6ebf5"
              fillOpacity={0.9}
              stroke="#0f141f"
              strokeWidth={1.25}
            />
            {/* Up fin vector */}
            <line
              x1={rings.origin.x}
              y1={rings.origin.y}
              x2={rings.upTip.x}
              y2={rings.upTip.y}
              stroke="#34d399"
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            {/* Nose dot */}
            <circle cx={rings.nose.x} cy={rings.nose.y} r={3.5} fill="#f87171" />

            {/* Legend */}
            <g transform="translate(14, 18)" fontSize={10} fontWeight={600}>
              <text x={0} y={0} fill="#60a5fa">
                ● Yaw ring (Z)
              </text>
              <text x={0} y={16} fill="#a78bfa">
                ● Pitch ring (Y)
              </text>
              <text x={0} y={32} fill={locked ? "#f87171" : "#fbbf24"}>
                ● Roll ring (X)
              </text>
            </g>
          </svg>
        </div>

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Yaw (Outer Z)"
            value={yaw}
            min={-180}
            max={180}
            step={5}
            formatValue={(v) => `${v}°`}
            onChange={setYaw}
          />
          <SliderControl
            label="Pitch (Middle Y)"
            value={pitch}
            min={-90}
            max={90}
            step={5}
            formatValue={(v) => `${v}°`}
            onChange={setPitch}
          />
          <SliderControl
            label="Roll (Inner X)"
            value={roll}
            min={-180}
            max={180}
            step={5}
            formatValue={(v) => `${v}°`}
            onChange={setRoll}
          />
        </div>
      </div>
    </WidgetContainer>
  );
}
