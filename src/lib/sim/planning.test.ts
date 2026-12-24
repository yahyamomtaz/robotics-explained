import { describe, expect, it } from "vitest";
import {
  anglesToCSpaceCell,
  computeArmCSpaceGrid,
  planToroidalCSpacePath,
  runGridPlanner,
  runRRTStar,
} from "./planning";

describe("Path planning and C-space simulations", () => {
  it("maps workspace obstacle into C-space and finds a collision-free toroidal path", () => {
    const lengths: [number, number] = [1.4, 1.2];
    const obstacles = [{ x: 1.2, y: 0.9, r: 0.45 }];
    const res = 36;
    const cspace = computeArmCSpaceGrid(lengths, obstacles, res);

    const occupiedCells = cspace.flat().filter(Boolean).length;
    expect(occupiedCells).toBeGreaterThan(20);
    expect(occupiedCells).toBeLessThan(res * res * 0.7);

    const start = anglesToCSpaceCell(-0.8, 0.4, res);
    const goal = anglesToCSpaceCell(1.8, -0.5, res);
    const path = planToroidalCSpacePath(cspace, start, goal);

    expect(path).not.toBeNull();
    expect(path!.every((c) => !cspace[c.row][c.col])).toBe(true);
  });

  it("A* expands fewer nodes than Dijkstra for an equivalent shortest path", () => {
    const rows = 14;
    const cols = 20;
    const grid = Array.from({ length: rows }, () =>
      Array<boolean>(cols).fill(false)
    );
    // Vertical wall with a gap at row 2
    for (let r = 3; r < 12; r += 1) {
      grid[r][10] = true;
    }

    const start = { col: 2, row: 7 };
    const goal = { col: 17, row: 7 };
    const dijkstra = runGridPlanner(grid, start, goal, "dijkstra");
    const astar = runGridPlanner(grid, start, goal, "astar");

    expect(dijkstra.path).not.toBeNull();
    expect(astar.path).not.toBeNull();
    expect(astar.pathLength).toBeCloseTo(dijkstra.pathLength, 4);
    expect(astar.expandedCount).toBeLessThan(dijkstra.expandedCount);
  });

  it("RRT* finds a valid collision-free path around a wall", () => {
    const rows = 14;
    const cols = 20;
    const grid = Array.from({ length: rows }, () =>
      Array<boolean>(cols).fill(false)
    );
    for (let r = 3; r < 11; r += 1) {
      grid[r][10] = true;
    }

    const res = runRRTStar(
      grid,
      { col: 2, row: 7 },
      { col: 17, row: 7 },
      { maxIter: 500, seed: 42 }
    );
    expect(res.path).not.toBeNull();
    expect(res.pathLength).toBeGreaterThan(14);
  });
});
