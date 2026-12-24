"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  type CircleObstacle,
  forwardKinematics,
} from "@/lib/sim/kinematics";
import {
  type GridCell,
  anglesToCSpaceCell,
  cSpaceCellToAngles,
  computeArmCSpaceGrid,
  planToroidalCSpacePath,
} from "@/lib/sim/planning";
import { useSimulationLoop } from "@/lib/hooks/useSimulationLoop";
import { WidgetContainer } from "@/components/widgets/shared/WidgetPrimitives";

const LENGTHS: [number, number] = [1.35, 1.15];
const CS_RES = 40;
const WS_SIZE = 270;
const CS_SIZE = 270;
const WS_CX = WS_SIZE / 2;
const WS_CY = WS_SIZE / 2;
const WS_SCALE = 48;

function toWs(x: number, y: number): { x: number; y: number } {
  return { x: WS_CX + x * WS_SCALE, y: WS_CY - y * WS_SCALE };
}

export default function CSpaceMirror() {
  const [obstacle, setObstacle] = useState<CircleObstacle>({
    x: 1.15,
    y: 0.75,
    r: 0.44,
  });
  const [angles, setAngles] = useState<[number, number]>([-0.7, 0.5]);
  const [path, setPath] = useState<GridCell[] | null>(null);
  const [pathIdx, setPathIdx] = useState(0);
  const [animating, setAnimating] = useState(false);
  const draggingObsRef = useRef(false);

  const cspace = useMemo(
    () => computeArmCSpaceGrid(LENGTHS, [obstacle], CS_RES),
    [obstacle]
  );

  const currentCell = useMemo(
    () => anglesToCSpaceCell(angles[0], angles[1], CS_RES),
    [angles]
  );

  const fk = useMemo(() => forwardKinematics(angles, LENGTHS), [angles]);

  useSimulationLoop({
    running: animating && path !== null && path.length > 0,
    fixedDt: 1 / 24,
    onStep: () => {
      if (!path) return;
      setPathIdx((prev) => {
        const next = prev + 1;
        if (next >= path.length) {
          setAnimating(false);
          return path.length - 1;
        }
        setAngles(cSpaceCellToAngles(path[next], CS_RES));
        return next;
      });
    },
  });

  const planToCell = useCallback(
    (goalCell: GridCell) => {
      if (cspace[goalCell.row]?.[goalCell.col]) return;
      const startCell = anglesToCSpaceCell(angles[0], angles[1], CS_RES);
      const found = planToroidalCSpacePath(cspace, startCell, goalCell);
      if (found && found.length > 0) {
        setPath(found);
        setPathIdx(0);
        setAnimating(true);
      }
    },
    [angles, cspace]
  );

  const handleWsPointer = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * WS_SIZE;
      const sy = ((e.clientY - rect.top) / rect.height) * WS_SIZE;
      const wx = (sx - WS_CX) / WS_SCALE;
      const wy = (WS_CY - sy) / WS_SCALE;
      setAnimating(false);
      setPath(null);
      setObstacle((prev) => ({
        ...prev,
        x: Math.max(-2.1, Math.min(2.1, wx)),
        y: Math.max(-2.1, Math.min(2.1, wy)),
      }));
    },
    []
  );

  const handleCsClick = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * CS_SIZE;
      const sy = ((e.clientY - rect.top) / rect.height) * CS_SIZE;
      const col = Math.min(CS_RES - 1, Math.max(0, Math.floor((sx / CS_SIZE) * CS_RES)));
      const row = Math.min(
        CS_RES - 1,
        Math.max(0, CS_RES - 1 - Math.floor((sy / CS_SIZE) * CS_RES))
      );
      planToCell({ col, row });
    },
    [planToCell]
  );

  const collisionRects = useMemo(() => {
    const rects: Array<{ col: number; row: number }> = [];
    for (let r = 0; r < CS_RES; r += 1) {
      for (let c = 0; c < CS_RES; c += 1) {
        if (cspace[r][c]) rects.push({ col: c, row: r });
      }
    }
    return rects;
  }, [cspace]);

  const cellPx = CS_SIZE / CS_RES;
  const jointsSvg = fk.joints.map((p) => toWs(p.x, p.y));
  const obsSvg = toWs(obstacle.x, obstacle.y);

  return (
    <WidgetContainer
      title="Workspace vs. Configuration Space (C-Space)"
      description="Left: physical 2-link arm and circular obstacle. Right: every (θ₁, θ₂) joint-angle pair, where red regions mark collisions and the arm shrinks to a single blue dot."
      prompt="Drag the amber circle in the left workspace and watch its bizarre curved shadow deform across the toroidal joint space on the right. Then tap any dark free point on the right to animate a collision-free arm path."
      onReset={() => {
        setObstacle({ x: 1.15, y: 0.75, r: 0.44 });
        setAngles([-0.7, 0.5]);
        setPath(null);
        setAnimating(false);
      }}
      headerRight={
        <button
          type="button"
          onClick={() => planToCell(anglesToCSpaceCell(1.9, -0.4, CS_RES))}
          className="min-h-8 rounded-md bg-accent px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-accent-dark"
        >
          Plan Around Obstacle
        </button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Left: Workspace */}
        <div>
          <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
            Workspace (x, y) — drag obstacle
          </div>
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            <svg
              viewBox={`0 0 ${WS_SIZE} ${WS_SIZE}`}
              className="block h-auto w-full touch-none cursor-grab active:cursor-grabbing"
              role="img"
              aria-label="2-link arm in 2D workspace with draggable circular obstacle"
              onPointerDown={(e) => {
                draggingObsRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                handleWsPointer(e);
              }}
              onPointerMove={(e) => {
                if (!draggingObsRef.current) return;
                handleWsPointer(e);
              }}
              onPointerUp={() => {
                draggingObsRef.current = false;
              }}
            >
              <circle
                cx={WS_CX}
                cy={WS_CY}
                r={(LENGTHS[0] + LENGTHS[1]) * WS_SCALE}
                fill="#3b82f6"
                fillOpacity={0.07}
                stroke="#334155"
                strokeDasharray="4 3"
              />
              <circle
                cx={obsSvg.x}
                cy={obsSvg.y}
                r={obstacle.r * WS_SCALE}
                fill="#f59e0b"
                fillOpacity={0.22}
                stroke="#fbbf24"
                strokeWidth={2}
              />
              <line
                x1={jointsSvg[0].x}
                y1={jointsSvg[0].y}
                x2={jointsSvg[1].x}
                y2={jointsSvg[1].y}
                stroke="#e6ebf5"
                strokeWidth={7}
                strokeLinecap="round"
              />
              <line
                x1={jointsSvg[1].x}
                y1={jointsSvg[1].y}
                x2={jointsSvg[2].x}
                y2={jointsSvg[2].y}
                stroke="#60a5fa"
                strokeWidth={5.5}
                strokeLinecap="round"
              />
              {jointsSvg.map((j, idx) => (
                <circle
                  key={idx}
                  cx={j.x}
                  cy={j.y}
                  r={idx === 0 ? 6 : 4.5}
                  fill={idx === 2 ? "#34d399" : "#0f141f"}
                  stroke="#e6ebf5"
                  strokeWidth={2}
                />
              ))}
            </svg>
          </div>
        </div>

        {/* Right: Joint C-Space */}
        <div>
          <div className="mb-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
            C-Space (θ₁ × θ₂) — tap free cell to plan
          </div>
          <div className="overflow-hidden rounded-lg border border-border bg-[#0b0e14]">
            <svg
              viewBox={`0 0 ${CS_SIZE} ${CS_SIZE}`}
              onClick={handleCsClick}
              className="block h-auto w-full cursor-crosshair"
              role="img"
              aria-label="Toroidal joint configuration space showing collision regions and planned path"
            >
              {/* Axis crosshairs at theta = 0 */}
              <line
                x1={CS_SIZE / 2}
                y1={0}
                x2={CS_SIZE / 2}
                y2={CS_SIZE}
                stroke="#1e293b"
              />
              <line
                x1={0}
                y1={CS_SIZE / 2}
                x2={CS_SIZE}
                y2={CS_SIZE / 2}
                stroke="#1e293b"
              />

              {/* Collision cells */}
              {collisionRects.map((c) => (
                <rect
                  key={`${c.col}-${c.row}`}
                  x={c.col * cellPx}
                  y={(CS_RES - 1 - c.row) * cellPx}
                  width={cellPx + 0.5}
                  height={cellPx + 0.5}
                  fill="#ef4444"
                  fillOpacity={0.55}
                />
              ))}

              {/* Planned path dots */}
              {path?.map((c, idx) => (
                <circle
                  key={`p-${idx}`}
                  cx={(c.col + 0.5) * cellPx}
                  cy={(CS_RES - 1 - c.row + 0.5) * cellPx}
                  r={idx === path.length - 1 ? 4 : 2.1}
                  fill={idx <= pathIdx ? "#34d399" : "#60a5fa"}
                />
              ))}

              {/* Current arm state point */}
              <circle
                cx={(currentCell.col + 0.5) * cellPx}
                cy={(CS_RES - 1 - currentCell.row + 0.5) * cellPx}
                r={5.5}
                fill="#3b82f6"
                stroke="#e6ebf5"
                strokeWidth={2}
              />

              <text x={8} y={CS_SIZE - 8} fontSize={9.5} fill="#94a3b8" className="font-mono">
                −π ← θ₁ → +π
              </text>
              <text x={8} y={14} fontSize={9.5} fill="#94a3b8" className="font-mono">
                +π θ₂
              </text>
            </svg>
          </div>
        </div>
      </div>
    </WidgetContainer>
  );
}
