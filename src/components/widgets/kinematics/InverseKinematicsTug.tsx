"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  type Point2D,
  forwardKinematics,
  solveTwoLinkAnalyticalIK,
  stepDampedJacobianIK,
} from "@/lib/sim/kinematics";
import { radToDeg } from "@/lib/sim/transforms";
import { useSimulationLoop } from "@/lib/hooks/useSimulationLoop";
import {
  SliderControl,
  ToggleControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 540;
const SVG_H = 310;
const CX = SVG_W / 2;
const CY = SVG_H / 2 + 12;
const SCALE = 48;
const L1 = 1.6;
const L2 = 1.3;
const LENGTHS = [L1, L2] as const;

function toSvg(p: Point2D): { x: number; y: number } {
  return { x: CX + p.x * SCALE, y: CY - p.y * SCALE };
}

function fromClient(
  clientX: number,
  clientY: number,
  rect: DOMRect
): Point2D {
  const sx = ((clientX - rect.left) / rect.width) * SVG_W;
  const sy = ((clientY - rect.top) / rect.height) * SVG_H;
  return {
    x: (sx - CX) / SCALE,
    y: (CY - sy) / SCALE,
  };
}

export default function InverseKinematicsTug() {
  const [target, setTarget] = useState<Point2D>({ x: 1.85, y: 0.95 });
  const [mode, setMode] = useState<"analytical" | "jacobian">("analytical");
  const [branch, setBranch] = useState<"elbow-down" | "elbow-up">("elbow-down");
  const [showOtherBranch, setShowOtherBranch] = useState(true);
  const [damping, setDamping] = useState(0.08);
  const [jacobianAngles, setJacobianAngles] = useState<number[]>([0.2, 0.9]);
  const [lastJointDelta, setLastJointDelta] = useState(0);
  const draggingRef = useRef(false);

  const analytical = useMemo(
    () => solveTwoLinkAnalyticalIK(target, L1, L2, branch),
    [target, branch]
  );
  const altAnalytical = useMemo(
    () =>
      solveTwoLinkAnalyticalIK(
        target,
        L1,
        L2,
        branch === "elbow-down" ? "elbow-up" : "elbow-down"
      ),
    [target, branch]
  );

  useSimulationLoop({
    running: mode === "jacobian",
    fixedDt: 1 / 60,
    onStep: () => {
      setJacobianAngles((prev) => {
        const res = stepDampedJacobianIK(prev, LENGTHS, target, {
          damping,
          stepSize: 0.35,
          maxDeltaRad: 0.35,
        });
        setLastJointDelta(res.maxJointDelta);
        return res.angles;
      });
    },
  });

  const activeAngles = mode === "analytical" ? analytical.angles : jacobianAngles;
  const fk = useMemo(
    () => forwardKinematics(activeAngles, LENGTHS),
    [activeAngles]
  );
  const altFk = useMemo(
    () => forwardKinematics(altAnalytical.angles, LENGTHS),
    [altAnalytical.angles]
  );

  const updateTargetFromPointer = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const pt = fromClient(e.clientX, e.clientY, rect);
      setTarget({
        x: Math.max(-3.6, Math.min(3.6, pt.x)),
        y: Math.max(-2.6, Math.min(2.6, pt.y)),
      });
    },
    []
  );

  const jointsSvg = fk.joints.map(toSvg);
  const altJointsSvg = altFk.joints.map(toSvg);
  const targetSvg = toSvg(target);
  const maxReach = L1 + L2;
  const minReach = Math.abs(L1 - L2);
  const singular = analytical.manipulabilityRatio < 0.16;

  return (
    <WidgetContainer
      title="Inverse Kinematics Tug & Singularities"
      description="Drag or tap anywhere in the plane to pull the hand target. Compare analytical elbow-up/down solutions against iterative Jacobian IK."
      prompt="Drag the target straight toward the outer dashed circle or across the center origin. Watch manipulability drop toward 0% (singularity)—then switch to Damped Jacobian IK and lower Damping λ to feel joint speeds spike."
      onReset={() => {
        setTarget({ x: 1.85, y: 0.95 });
        setMode("analytical");
        setBranch("elbow-down");
        setShowOtherBranch(true);
        setDamping(0.08);
        setJacobianAngles([0.2, 0.9]);
      }}
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
            !analytical.reachable
              ? "bg-error/10 text-error"
              : singular
                ? "bg-warning/10 text-warning"
                : "bg-success/10 text-success"
          }`}
        >
          {!analytical.reachable
            ? "Out of reach"
            : singular
              ? "Near singularity"
              : `Manipulability ${Math.round(analytical.manipulabilityRatio * 100)}%`}
        </span>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode("analytical")}
            className={`min-h-8 rounded-md border px-3 text-xs font-medium transition-colors ${
              mode === "analytical"
                ? "border-accent bg-accent text-white"
                : "border-border bg-surface text-muted hover:border-foreground/25 hover:text-foreground"
            }`}
          >
            Analytical IK
          </button>
          <button
            type="button"
            onClick={() => {
              setJacobianAngles([...analytical.angles]);
              setMode("jacobian");
            }}
            className={`min-h-8 rounded-md border px-3 text-xs font-medium transition-colors ${
              mode === "jacobian"
                ? "border-accent bg-accent text-white"
                : "border-border bg-surface text-muted hover:border-foreground/25 hover:text-foreground"
            }`}
          >
            Jacobian IK (iterative)
          </button>
          <button
            type="button"
            onClick={() => setTarget({ x: 2.88, y: 0.05 })}
            className="ml-auto min-h-8 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-muted hover:border-foreground/25 hover:text-foreground"
          >
            Jump to Singularity
          </button>
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full touch-none cursor-crosshair"
            role="img"
            aria-label="Interactive 2-link arm inverse kinematics playground"
            onPointerDown={(e) => {
              draggingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              updateTargetFromPointer(e);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              updateTargetFromPointer(e);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
          >
            {/* Outer and inner workspace boundaries */}
            <circle
              cx={CX}
              cy={CY}
              r={maxReach * SCALE}
              fill="#3b82f6"
              fillOpacity={0.08}
              stroke="#3b82f6"
              strokeOpacity={0.4}
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
            <circle
              cx={CX}
              cy={CY}
              r={minReach * SCALE}
              fill="#0f141f"
              stroke="#334155"
              strokeWidth={1.25}
              strokeDasharray="3 3"
            />

            {/* Alternate analytical branch ghost */}
            {mode === "analytical" && showOtherBranch && (
              <g opacity={0.28}>
                <line
                  x1={altJointsSvg[0].x}
                  y1={altJointsSvg[0].y}
                  x2={altJointsSvg[1].x}
                  y2={altJointsSvg[1].y}
                  stroke="#8b5cf6"
                  strokeWidth={6}
                  strokeLinecap="round"
                  strokeDasharray="5 4"
                />
                <line
                  x1={altJointsSvg[1].x}
                  y1={altJointsSvg[1].y}
                  x2={altJointsSvg[2].x}
                  y2={altJointsSvg[2].y}
                  stroke="#8b5cf6"
                  strokeWidth={5}
                  strokeLinecap="round"
                  strokeDasharray="5 4"
                />
              </g>
            )}

            {/* Active arm */}
            <line
              x1={jointsSvg[0].x}
              y1={jointsSvg[0].y}
              x2={jointsSvg[1].x}
              y2={jointsSvg[1].y}
              stroke="#e6ebf5"
              strokeWidth={8}
              strokeLinecap="round"
            />
            <line
              x1={jointsSvg[1].x}
              y1={jointsSvg[1].y}
              x2={jointsSvg[2].x}
              y2={jointsSvg[2].y}
              stroke={singular ? "#fbbf24" : "#60a5fa"}
              strokeWidth={6.5}
              strokeLinecap="round"
            />
            {jointsSvg.map((j, idx) => (
              <circle
                key={idx}
                cx={j.x}
                cy={j.y}
                r={idx === 0 ? 7 : 5.5}
                fill={idx === 2 ? "#34d399" : "#0f141f"}
                stroke="#e6ebf5"
                strokeWidth={2}
              />
            ))}

            {/* Draggable target */}
            <circle
              cx={targetSvg.x}
              cy={targetSvg.y}
              r={10}
              fill="#f59e0b"
              fillOpacity={0.22}
              stroke="#f59e0b"
              strokeWidth={2}
            />
            <circle cx={targetSvg.x} cy={targetSvg.y} r={3.5} fill="#d97706" />
          </svg>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-surface p-3 text-center">
          <div>
            <div className="text-[11px] font-medium text-muted">
              Angles (θ₁, θ₂)
            </div>
            <div className="font-mono text-xs font-semibold text-foreground">
              {radToDeg(activeAngles[0]).toFixed(0)}°,{" "}
              {radToDeg(activeAngles[1]).toFixed(0)}°
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">
              Target Dist
            </div>
            <div className="font-mono text-xs font-semibold text-foreground">
              {Math.hypot(target.x, target.y).toFixed(2)} / {maxReach.toFixed(1)} m
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">
              {mode === "jacobian" ? "Last Step |Δq|" : "Manipulability"}
            </div>
            <div className="font-mono text-xs font-semibold text-foreground">
              {mode === "jacobian"
                ? `${radToDeg(lastJointDelta).toFixed(1)}°/tick`
                : `${Math.round(analytical.manipulabilityRatio * 100)}%`}
            </div>
          </div>
        </div>

        {mode === "analytical" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <ToggleControl
              label={`Branch: ${branch === "elbow-down" ? "Elbow-Down (+θ₂)" : "Elbow-Up (−θ₂)"}`}
              description="Flip between the two mirror-image inverse solutions"
              checked={branch === "elbow-up"}
              onChange={(up) => setBranch(up ? "elbow-up" : "elbow-down")}
            />
            <ToggleControl
              label="Show Alternate Solution Ghost"
              description="Display the second valid posture reaching the same point"
              checked={showOtherBranch}
              onChange={setShowOtherBranch}
            />
          </div>
        ) : (
          <SliderControl
            label="Damping Factor (λ)"
            value={damping}
            min={0.01}
            max={0.45}
            step={0.01}
            formatValue={(v) => v.toFixed(2)}
            onChange={setDamping}
          />
        )}
      </div>
    </WidgetContainer>
  );
}
