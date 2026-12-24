"use client";

import { useCallback, useMemo, useState } from "react";
import {
  type GridCell,
  runGridPlanner,
  runRRTStar,
} from "@/lib/sim/planning";
import { WidgetContainer } from "@/components/widgets/shared/WidgetPrimitives";

const COLS = 22;
const ROWS = 14;
const CELL_PX = 24;
const SVG_W = COLS * CELL_PX;
const SVG_H = ROWS * CELL_PX;
const START: GridCell = { col: 2, row: 7 };
const GOAL: GridCell = { col: 19, row: 7 };

function makePresetGrid(preset: "u-trap" | "narrow" | "clear"): boolean[][] {
  const g = Array.from({ length: ROWS }, () => Array<boolean>(COLS).fill(false));
  if (preset === "u-trap") {
    for (let r = 3; r <= 10; r += 1) g[r][11] = true;
    for (let c = 7; c <= 11; c += 1) {
      g[3][c] = true;
      g[10][c] = true;
    }
  } else if (preset === "narrow") {
    for (let r = 0; r < ROWS; r += 1) {
      if (r !== 6 && r !== 7) g[r][10] = true;
      if (r !== 2 && r !== 11) g[r][15] = true;
    }
  }
  return g;
}

export default function GridVsRRT() {
  const [grid, setGrid] = useState<boolean[][]>(() => makePresetGrid("u-trap"));
  const [algo, setAlgo] = useState<"dijkstra" | "astar" | "rrt">("astar");
  const [seed, setSeed] = useState(73);

  const toggleCell = useCallback((col: number, row: number) => {
    if (
      (col === START.col && row === START.row) ||
      (col === GOAL.col && row === GOAL.row)
    ) {
      return;
    }
    setGrid((prev) =>
      prev.map((rArr, r) =>
        r === row ? rArr.map((val, c) => (c === col ? !val : val)) : rArr
      )
    );
  }, []);

  const gridResult = useMemo(() => {
    if (algo === "rrt") return null;
    return runGridPlanner(grid, START, GOAL, algo);
  }, [grid, algo]);

  const rrtResult = useMemo(() => {
    if (algo !== "rrt") return null;
    return runRRTStar(grid, START, GOAL, { maxIter: 420, seed });
  }, [grid, algo, seed]);

  const found =
    algo === "rrt" ? Boolean(rrtResult?.path) : Boolean(gridResult?.path);
  const exploredCount =
    algo === "rrt"
      ? (rrtResult?.nodes.length ?? 0)
      : (gridResult?.expandedCount ?? 0);
  const pathLength =
    algo === "rrt"
      ? (rrtResult?.pathLength ?? 0)
      : (gridResult?.pathLength ?? 0);

  return (
    <WidgetContainer
      title="Dijkstra vs. A* vs. RRT* Path Planners"
      description="Tap grid cells to paint or erase obstacles, then switch planners to compare how each explores space."
      prompt="Switch between Dijkstra and A* on the U-Trap preset—both find the exact same shortest length, yet A* expands far fewer blue cells. Then switch to RRT* and tap Resample to see probabilistic tree exploration."
      onReset={() => {
        setGrid(makePresetGrid("u-trap"));
        setAlgo("astar");
        setSeed(73);
      }}
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
            found ? "bg-success/10 text-success" : "bg-error/10 text-error"
          }`}
        >
          {found ? `Length ${pathLength.toFixed(1)}` : "No path found"}
        </span>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["dijkstra", "Dijkstra"],
                ["astar", "A* Search"],
                ["rrt", "RRT* (Sampling)"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setAlgo(key)}
                className={`min-h-8 rounded-md border px-3 text-xs font-medium transition-colors ${
                  algo === key
                    ? "border-accent bg-accent text-white"
                    : "border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setGrid(makePresetGrid("u-trap"))}
              className="min-h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-muted hover:text-foreground"
            >
              U-Trap
            </button>
            <button
              type="button"
              onClick={() => setGrid(makePresetGrid("narrow"))}
              className="min-h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-muted hover:text-foreground"
            >
              Narrow Gap
            </button>
            {algo === "rrt" && (
              <button
                type="button"
                onClick={() => setSeed((s) => s + 11)}
                className="min-h-8 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-accent-dark hover:border-accent"
              >
                Resample Tree
              </button>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-[#0b0e14]">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full cursor-pointer"
            role="img"
            aria-label="2D obstacle grid comparing Dijkstra, A*, and RRT* path planning"
          >
            {/* Visited grid cells (Dijkstra / A*) */}
            {gridResult?.visited.map((c, idx) => (
              <rect
                key={`v-${idx}`}
                x={c.col * CELL_PX}
                y={c.row * CELL_PX}
                width={CELL_PX}
                height={CELL_PX}
                fill="#3b82f6"
                fillOpacity={0.22}
              />
            ))}

            {/* RRT* tree branches */}
            {rrtResult?.nodes.map((n, idx) => {
              if (n.parent === -1) return null;
              const p = rrtResult.nodes[n.parent];
              return (
                <line
                  key={`e-${idx}`}
                  x1={p.x * CELL_PX}
                  y1={p.y * CELL_PX}
                  x2={n.x * CELL_PX}
                  y2={n.y * CELL_PX}
                  stroke="#60a5fa"
                  strokeOpacity={0.45}
                  strokeWidth={1.1}
                />
              );
            })}

            {/* Clickable cells & obstacle blocks */}
            {grid.map((rowArr, r) =>
              rowArr.map((isObs, c) => (
                <rect
                  key={`${c}-${r}`}
                  x={c * CELL_PX}
                  y={r * CELL_PX}
                  width={CELL_PX}
                  height={CELL_PX}
                  fill={isObs ? "#334155" : "transparent"}
                  stroke="#1e293b"
                  strokeWidth={0.75}
                  onClick={() => toggleCell(c, r)}
                />
              ))
            )}

            {/* Final grid path */}
            {gridResult?.path && (
              <polyline
                points={gridResult.path
                  .map(
                    (c) =>
                      `${((c.col + 0.5) * CELL_PX).toFixed(1)},${((c.row + 0.5) * CELL_PX).toFixed(1)}`
                  )
                  .join(" ")}
                fill="none"
                stroke="#34d399"
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Final RRT* path */}
            {rrtResult?.path && (
              <polyline
                points={rrtResult.path
                  .map(
                    (p) =>
                      `${(p.x * CELL_PX).toFixed(1)},${(p.y * CELL_PX).toFixed(1)}`
                  )
                  .join(" ")}
                fill="none"
                stroke="#34d399"
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Start & Goal markers */}
            <circle
              cx={(START.col + 0.5) * CELL_PX}
              cy={(START.row + 0.5) * CELL_PX}
              r={7}
              fill="#3b82f6"
              stroke="#e6ebf5"
              strokeWidth={2}
            />
            <circle
              cx={(GOAL.col + 0.5) * CELL_PX}
              cy={(GOAL.row + 0.5) * CELL_PX}
              r={7}
              fill="#fbbf24"
              stroke="#0f141f"
              strokeWidth={2}
            />
          </svg>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface p-3 text-center">
          <div>
            <div className="text-[11px] font-medium text-muted">
              {algo === "rrt" ? "Tree Nodes Sampled" : "Grid Cells Expanded"}
            </div>
            <div className="font-mono text-sm font-semibold text-foreground">
              {exploredCount}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">
              Path Length
            </div>
            <div className="font-mono text-sm font-semibold text-foreground">
              {found ? `${pathLength.toFixed(2)} cells` : "Blocked"}
            </div>
          </div>
        </div>
      </div>
    </WidgetContainer>
  );
}
