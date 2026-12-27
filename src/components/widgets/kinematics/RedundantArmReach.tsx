"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  type CircleObstacle,
  type Point2D,
  forwardKinematics,
  minArmClearance,
  stepDampedJacobianIK,
} from "@/lib/sim/kinematics";
import { useSimulationLoop } from "@/lib/hooks/useSimulationLoop";
import {
  ToggleControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 540;
const SVG_H = 300;
const CX = 120;
const CY = 165;
const SCALE = 78;
const LENGTHS = [1.1, 1.0, 0.9, 0.8] as const;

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

export default function RedundantArmReach() {
  const [target] = useState<Point2D>({ x: 2.5, y: 0.45 });
  const [obstacle, setObstacle] = useState<CircleObstacle>({
    x: 1.25,
    y: 0.25,
    r: 0.42,
  });
  const [avoidObstacle, setAvoidObstacle] = useState(true);
  const [angles, setAngles] = useState<number[]>([0.2, -0.1, 0.1, -0.1]);
  const draggingRef = useRef(false);

  useSimulationLoop({
    running: true,
    fixedDt: 1 / 60,
    onStep: () => {
      setAngles((prev) =>
        stepDampedJacobianIK(prev, LENGTHS, target, {
          damping: 0.08,
          stepSize: 0.35,
          maxDeltaRad: 0.16,
          obstacle: avoidObstacle ? obstacle : null,
          nullSpaceGain: 0.65,
        }).angles
      );
    },
  });

  const fk = useMemo(() => forwardKinematics(angles, LENGTHS), [angles]);
  const clearance = useMemo(
    () => minArmClearance(angles, LENGTHS, obstacle),
    [angles, obstacle]
  );
  const handErr = Math.hypot(
    target.x - fk.endEffector.x,
    target.y - fk.endEffector.y
  );

  const moveObstacle = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pt = fromClient(e.clientX, e.clientY, rect);
    setObstacle((prev) => ({
      ...prev,
      x: Math.max(0.45, Math.min(2.2, pt.x)),
      y: Math.max(-1.2, Math.min(1.4, pt.y)),
    }));
  }, []);

  const jointsSvg = fk.joints.map(toSvg);
  const targetSvg = toSvg(target);
  const obsSvg = toSvg(obstacle);
  const colliding = clearance < 0;

  return (
    <WidgetContainer
      title="Redundant 4-Link Arm & Null-Space Motion"
      description="4 joints reaching a 2D point leave 2 extra degrees of freedom. Drag the red obstacle into the elbow and watch the arm reconfigure without moving its hand."
      prompt="Drag the red obstacle up and down through the middle links while Null-Space Avoidance is ON. The hand stays fixed on the green target while the elbow dodges. Toggle avoidance OFF to see the links collide."
      onReset={() => {
        setObstacle({ x: 1.25, y: 0.25, r: 0.42 });
        setAvoidObstacle(true);
        setAngles([0.2, -0.1, 0.1, -0.1]);
      }}
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
            colliding
              ? "bg-error/10 text-error"
              : "bg-success/10 text-success"
          }`}
        >
          {colliding
            ? "Collision!"
            : `Clearance +${clearance.toFixed(2)} m · Hand err ${handErr.toFixed(2)} m`}
        </span>
      }
    >
      <div className="space-y-4">
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full touch-none cursor-grab active:cursor-grabbing"
            role="img"
            aria-label="4-link redundant robot arm avoiding a draggable circular obstacle via null-space motion"
            onPointerDown={(e) => {
              draggingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              moveObstacle(e);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              moveObstacle(e);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
          >
            <line x1={20} y1={CY} x2={SVG_W - 20} y2={CY} stroke="#1e293b" strokeWidth={1} />

            {/* Draggable obstacle */}
            <circle
              cx={obsSvg.x}
              cy={obsSvg.y}
              r={obstacle.r * SCALE}
              fill={colliding ? "#ef4444" : "#f59e0b"}
              fillOpacity={0.2}
              stroke={colliding ? "#ef4444" : "#f59e0b"}
              strokeWidth={2}
            />
            <text
              x={obsSvg.x}
              y={obsSvg.y + 3}
              textAnchor="middle"
              fontSize={9.5}
              fontWeight={600}
              fill={colliding ? "#fca5a5" : "#fcd34d"}
            >
              Drag me
            </text>

            {/* Fixed hand target */}
            <circle
              cx={targetSvg.x}
              cy={targetSvg.y}
              r={10}
              fill="#10b981"
              fillOpacity={0.2}
              stroke="#10b981"
              strokeWidth={2}
            />
            <circle cx={targetSvg.x} cy={targetSvg.y} r={3.5} fill="#10b981" />

            {/* 4-link arm */}
            {jointsSvg.slice(0, -1).map((start, idx) => {
              const end = jointsSvg[idx + 1];
              return (
                <line
                  key={idx}
                  x1={start.x}
                  y1={start.y}
                  x2={end.x}
                  y2={end.y}
                  stroke={idx % 2 === 0 ? "#e6ebf5" : "#60a5fa"}
                  strokeWidth={7 - idx * 0.8}
                  strokeLinecap="round"
                />
              );
            })}

            {jointsSvg.map((j, idx) => (
              <circle
                key={`j-${idx}`}
                cx={j.x}
                cy={j.y}
                r={idx === 0 ? 7 : 5}
                fill={idx === jointsSvg.length - 1 ? "#34d399" : "#0f141f"}
                stroke="#e6ebf5"
                strokeWidth={2}
              />
            ))}
          </svg>
        </div>

        <ToggleControl
          label="Null-Space Obstacle Avoidance"
          description="Project obstacle repulsion into (I − J⁺J) so elbows dodge while the hand stays fixed"
          checked={avoidObstacle}
          onChange={setAvoidObstacle}
        />
      </div>
    </WidgetContainer>
  );
}
