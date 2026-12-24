"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  CELL_SIZE,
  GRID_COLS,
  GRID_ROWS,
  type Pose2D,
  ROOM_H,
  ROOM_W,
  ROOM_WALLS,
  castLidarScan,
  createEmptyLogOddsGrid,
  logOddsToProb,
  updateOccupancyGrid,
} from "@/lib/sim/slam";
import { useSimulationLoop } from "@/lib/hooks/useSimulationLoop";
import {
  PlaybackBar,
  ToggleControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 560;
const SVG_H = Math.round((SVG_W * ROOM_H) / ROOM_W);

const EXPLORE_WAYPOINTS: Array<{ x: number; y: number }> = [
  { x: 1.8, y: 1.6 },
  { x: 1.8, y: 5.4 },
  { x: 5.4, y: 5.5 },
  { x: 8.6, y: 5.5 },
  { x: 8.7, y: 1.4 },
  { x: 5.2, y: 1.5 },
  { x: 5.4, y: 5.2 },
];

function toSvgX(x: number): number {
  return (x / ROOM_W) * SVG_W;
}

function toSvgY(y: number): number {
  return SVG_H - (y / ROOM_H) * SVG_H;
}

function isInsidePillar(x: number, y: number): boolean {
  return x >= 6.45 && x <= 7.95 && y >= 2.05 && y <= 4.65;
}

export default function OccupancyGridPainter() {
  const initialPose: Pose2D = { x: 1.8, y: 1.6, theta: 0.4 };
  const [pose, setPose] = useState<Pose2D>(initialPose);
  const [grid, setGrid] = useState<Float32Array>(() => {
    const empty = createEmptyLogOddsGrid();
    return updateOccupancyGrid(empty, initialPose, castLidarScan(initialPose));
  });
  const [autoExplore, setAutoExplore] = useState(false);
  const [showTruth, setShowTruth] = useState(false);
  const wpIdxRef = useRef(1);
  const draggingRef = useRef(false);

  const handleReset = useCallback(() => {
    setAutoExplore(false);
    wpIdxRef.current = 1;
    const p: Pose2D = { x: 1.8, y: 1.6, theta: 0.4 };
    setPose(p);
    setGrid(updateOccupancyGrid(createEmptyLogOddsGrid(), p, castLidarScan(p)));
  }, []);

  const moveRoverTo = useCallback((wx: number, wy: number) => {
    const cx = Math.max(0.7, Math.min(ROOM_W - 0.7, wx));
    const cy = Math.max(0.7, Math.min(ROOM_H - 0.7, wy));
    if (isInsidePillar(cx, cy)) return;
    setPose((prev) => {
      const theta = Math.atan2(cy - prev.y, cx - prev.x);
      const nextPose = {
        x: cx,
        y: cy,
        theta: Math.hypot(cy - prev.y, cx - prev.x) > 0.05 ? theta : prev.theta,
      };
      const rays = castLidarScan(nextPose);
      setGrid((g) => updateOccupancyGrid(g, nextPose, rays));
      return nextPose;
    });
  }, []);

  useSimulationLoop({
    running: autoExplore,
    fixedDt: 1 / 20,
    onStep: (dt) => {
      setPose((prev) => {
        const target = EXPLORE_WAYPOINTS[wpIdxRef.current];
        const dx = target.x - prev.x;
        const dy = target.y - prev.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.25) {
          wpIdxRef.current = (wpIdxRef.current + 1) % EXPLORE_WAYPOINTS.length;
        }
        const speed = 2.1;
        const step = Math.min(dist, speed * dt);
        const theta = Math.atan2(dy, dx);
        const nextPose = {
          x: prev.x + Math.cos(theta) * step,
          y: prev.y + Math.sin(theta) * step,
          theta,
        };
        const rays = castLidarScan(nextPose);
        setGrid((g) => updateOccupancyGrid(g, nextPose, rays));
        return nextPose;
      });
    },
  });

  const activeRays = useMemo(() => castLidarScan(pose), [pose]);

  const { exploredPct, cells } = useMemo(() => {
    let known = 0;
    const rects: Array<{ col: number; row: number; fill: string }> = [];
    for (let r = 0; r < GRID_ROWS; r += 1) {
      for (let c = 0; c < GRID_COLS; c += 1) {
        const l = grid[r * GRID_COLS + c];
        if (Math.abs(l) > 0.12) known += 1;
        const p = logOddsToProb(l);
        if (Math.abs(l) < 0.08) continue; // Unknown uses SVG background
        const fill =
          p > 0.62
            ? "#e6ebf5"
            : p > 0.52
              ? "#64748b"
              : p < 0.38
                ? "#0b0e14"
                : "#161f30";
        rects.push({ col: c, row: r, fill });
      }
    }
    return {
      exploredPct: Math.round((known / (GRID_COLS * GRID_ROWS)) * 100),
      cells: rects,
    };
  }, [grid]);

  const handlePointer = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * SVG_W;
      const sy = ((e.clientY - rect.top) / rect.height) * SVG_H;
      const wx = (sx / SVG_W) * ROOM_W;
      const wy = ((SVG_H - sy) / SVG_H) * ROOM_H;
      moveRoverTo(wx, wy);
    },
    [moveRoverTo]
  );

  const cellW = (CELL_SIZE / ROOM_W) * SVG_W;
  const cellH = (CELL_SIZE / ROOM_H) * SVG_H;

  return (
    <WidgetContainer
      title="Log-Odds Occupancy Grid Mapper"
      description="Drag or tap inside the room (or tap Auto-Explore) to sweep a 360° LiDAR scanner. Traversed rays carve out dark free space; laser hits accumulate bright occupied wall cells."
      prompt="Tap Auto-Explore to watch the rover map hidden interior partitions and a central pillar. Notice how cells start gray (unknown, p = 0.5) and sharpen as multiple scans agree. Toggle Reveal Hidden Walls to compare."
      onReset={handleReset}
      headerRight={
        <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground ring-1 ring-inset ring-border">
          Mapped: {exploredPct}%
        </span>
      }
    >
      <div className="space-y-4">
        <PlaybackBar
          running={autoExplore}
          onToggleRun={() => setAutoExplore((r) => !r)}
          onReset={handleReset}
          runLabel="Auto-Explore"
          pauseLabel="Pause"
          statusText="Unknown: slate · Free: black · Wall: bright"
        />

        <div className="overflow-hidden rounded-lg border border-border bg-[#1e293b]">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full touch-none cursor-crosshair"
            role="img"
            aria-label="2D probabilistic log-odds occupancy grid being mapped by a LiDAR rover"
            onPointerDown={(e) => {
              setAutoExplore(false);
              draggingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              handlePointer(e);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              handlePointer(e);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
          >
            {/* Occupancy cells */}
            {cells.map((cell) => (
              <rect
                key={`${cell.col}-${cell.row}`}
                x={cell.col * cellW}
                y={SVG_H - (cell.row + 1) * cellH}
                width={cellW + 0.4}
                height={cellH + 0.4}
                fill={cell.fill}
              />
            ))}

            {/* Optional ground-truth walls overlay */}
            {showTruth &&
              ROOM_WALLS.map((w, idx) => (
                <line
                  key={idx}
                  x1={toSvgX(w.x1)}
                  y1={toSvgY(w.y1)}
                  x2={toSvgX(w.x2)}
                  y2={toSvgY(w.y2)}
                  stroke="#34d399"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                  opacity={0.85}
                />
              ))}

            {/* Active LiDAR rays */}
            {activeRays.map((ray, idx) => (
              <line
                key={idx}
                x1={toSvgX(pose.x)}
                y1={toSvgY(pose.y)}
                x2={toSvgX(ray.hitX)}
                y2={toSvgY(ray.hitY)}
                stroke="#fbbf24"
                strokeOpacity={0.22}
                strokeWidth={1}
              />
            ))}

            {/* Rover */}
            <g
              transform={`translate(${toSvgX(pose.x)}, ${toSvgY(pose.y)}) rotate(${(-pose.theta * 180) / Math.PI})`}
            >
              <circle
                cx={0}
                cy={0}
                r={8}
                fill="#3b82f6"
                stroke="#e6ebf5"
                strokeWidth={2}
              />
              <polygon points="5,-3 11,0 5,3" fill="#fbbf24" />
            </g>
          </svg>
        </div>

        <ToggleControl
          label="Reveal Hidden Ground-Truth Walls"
          description="Overlay exact room geometry in dashed green to inspect map accuracy"
          checked={showTruth}
          onChange={setShowTruth}
        />
      </div>
    </WidgetContainer>
  );
}
