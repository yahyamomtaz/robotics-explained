import {
  type CircleObstacle,
  minArmClearance,
} from "./kinematics";
import { createRng } from "./sensors";

export interface GridCell {
  col: number;
  row: number;
}

/**
 * Computes a binary 2D Configuration Space (C-space) obstacle map for a 2-link arm
 * over theta1, theta2 in [-pi, pi). True = cell is in collision with an obstacle.
 */
export function computeArmCSpaceGrid(
  lengths: readonly [number, number],
  obstacles: readonly CircleObstacle[],
  res = 44
): boolean[][] {
  const grid: boolean[][] = [];
  for (let r = 0; r < res; r += 1) {
    const row: boolean[] = [];
    const theta2 = -Math.PI + ((r + 0.5) / res) * (2 * Math.PI);
    for (let c = 0; c < res; c += 1) {
      const theta1 = -Math.PI + ((c + 0.5) / res) * (2 * Math.PI);
      let collided = false;
      for (const obs of obstacles) {
        if (minArmClearance([theta1, theta2], lengths, obs) <= 0.03) {
          collided = true;
          break;
        }
      }
      row.push(collided);
    }
    grid.push(row);
  }
  return grid;
}

export function anglesToCSpaceCell(
  theta1: number,
  theta2: number,
  res: number
): GridCell {
  const norm = (a: number) => {
    let v = (a + Math.PI) % (2 * Math.PI);
    if (v < 0) v += 2 * Math.PI;
    return Math.min(res - 1, Math.floor((v / (2 * Math.PI)) * res));
  };
  return { col: norm(theta1), row: norm(theta2) };
}

export function cSpaceCellToAngles(
  cell: GridCell,
  res: number
): [number, number] {
  return [
    -Math.PI + ((cell.col + 0.5) / res) * (2 * Math.PI),
    -Math.PI + ((cell.row + 0.5) / res) * (2 * Math.PI),
  ];
}

/**
 * Shortest collision-free path on the toroidal C-space grid (wraps -pi <-> +pi).
 */
export function planToroidalCSpacePath(
  cspace: readonly (readonly boolean[])[],
  start: GridCell,
  goal: GridCell
): GridCell[] | null {
  const res = cspace.length;
  if (
    cspace[start.row]?.[start.col] ||
    cspace[goal.row]?.[goal.col]
  ) {
    return null;
  }

  const key = (c: number, r: number) => r * res + c;
  const parent = new Int32Array(res * res).fill(-1);
  const visited = new Uint8Array(res * res);

  const queue: GridCell[] = [start];
  visited[key(start.col, start.row)] = 1;

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let found = false;
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head];
    head += 1;
    if (cur.col === goal.col && cur.row === goal.row) {
      found = true;
      break;
    }

    for (const [dc, dr] of dirs) {
      const nc = (cur.col + dc + res) % res;
      const nr = (cur.row + dr + res) % res;
      const nk = key(nc, nr);
      if (visited[nk] || cspace[nr][nc]) continue;
      visited[nk] = 1;
      parent[nk] = key(cur.col, cur.row);
      queue.push({ col: nc, row: nr });
    }
  }

  if (!found) return null;

  const path: GridCell[] = [];
  let curKey = key(goal.col, goal.row);
  const startKey = key(start.col, start.row);
  while (curKey !== -1) {
    path.push({ col: curKey % res, row: Math.floor(curKey / res) });
    if (curKey === startKey) break;
    curKey = parent[curKey];
  }
  return path.reverse();
}

export interface GridPlannerResult {
  path: GridCell[] | null;
  visited: GridCell[];
  expandedCount: number;
  pathLength: number;
}

/**
 * Runs Dijkstra or A* (octile/Euclidean heuristic) on a 2D occupancy grid.
 */
export function runGridPlanner(
  obstacles: readonly (readonly boolean[])[],
  start: GridCell,
  goal: GridCell,
  algorithm: "dijkstra" | "astar"
): GridPlannerResult {
  const rows = obstacles.length;
  const cols = obstacles[0]?.length ?? 0;
  const key = (c: number, r: number) => r * cols + c;

  if (
    obstacles[start.row]?.[start.col] ||
    obstacles[goal.row]?.[goal.col]
  ) {
    return { path: null, visited: [], expandedCount: 0, pathLength: 0 };
  }

  const gScore = new Float64Array(rows * cols).fill(Infinity);
  const parent = new Int32Array(rows * cols).fill(-1);
  const closed = new Uint8Array(rows * cols);
  const visited: GridCell[] = [];

  const heuristic = (c: number, r: number) =>
    algorithm === "astar" ? Math.hypot(goal.col - c, goal.row - r) : 0;

  const startKey = key(start.col, start.row);
  gScore[startKey] = 0;

  const open: Array<{ col: number; row: number; f: number }> = [
    { col: start.col, row: start.row, f: heuristic(start.col, start.row) },
  ];

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ];

  let found = false;
  while (open.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i += 1) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const cur = open.splice(bestIdx, 1)[0];
    const ck = key(cur.col, cur.row);
    if (closed[ck]) continue;
    closed[ck] = 1;
    visited.push({ col: cur.col, row: cur.row });

    if (cur.col === goal.col && cur.row === goal.row) {
      found = true;
      break;
    }

    for (const [dc, dr, stepCost] of dirs) {
      const nc = cur.col + dc;
      const nr = cur.row + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      if (obstacles[nr][nc]) continue;
      // Avoid diagonal corner-cutting across two adjacent obstacles
      if (dc !== 0 && dr !== 0 && (obstacles[cur.row][nc] || obstacles[nr][cur.col])) {
        continue;
      }
      const nk = key(nc, nr);
      if (closed[nk]) continue;
      const tentativeG = gScore[ck] + stepCost;
      if (tentativeG < gScore[nk]) {
        gScore[nk] = tentativeG;
        parent[nk] = ck;
        open.push({ col: nc, row: nr, f: tentativeG + heuristic(nc, nr) });
      }
    }
  }

  if (!found) {
    return {
      path: null,
      visited,
      expandedCount: visited.length,
      pathLength: 0,
    };
  }

  const path: GridCell[] = [];
  let curKey = key(goal.col, goal.row);
  while (curKey !== -1) {
    path.push({ col: curKey % cols, row: Math.floor(curKey / cols) });
    if (curKey === startKey) break;
    curKey = parent[curKey];
  }
  path.reverse();

  return {
    path,
    visited,
    expandedCount: visited.length,
    pathLength: gScore[key(goal.col, goal.row)],
  };
}

export interface RRTNode {
  x: number;
  y: number;
  parent: number;
  cost: number;
}

export interface RRTResult {
  nodes: RRTNode[];
  path: Array<{ x: number; y: number }> | null;
  pathLength: number;
}

function isSegmentCollisionFree(
  obstacles: readonly (readonly boolean[])[],
  x0: number,
  y0: number,
  x1: number,
  y1: number
): boolean {
  const rows = obstacles.length;
  const cols = obstacles[0]?.length ?? 0;
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(2, Math.ceil(dist * 4));
  for (let i = 0; i <= steps; i += 1) {
    const f = i / steps;
    const cx = Math.floor(x0 + (x1 - x0) * f);
    const cy = Math.floor(y0 + (y1 - y0) * f);
    if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return false;
    if (obstacles[cy][cx]) return false;
  }
  return true;
}

/**
 * Sampling-based RRT* planner in continuous grid coordinates [0, cols] x [0, rows].
 */
export function runRRTStar(
  obstacles: readonly (readonly boolean[])[],
  start: GridCell,
  goal: GridCell,
  options: { maxIter?: number; stepSize?: number; seed?: number } = {}
): RRTResult {
  const rows = obstacles.length;
  const cols = obstacles[0]?.length ?? 0;
  const maxIter = options.maxIter ?? 450;
  const stepSize = options.stepSize ?? 1.35;
  const rewireRadius = 2.4;
  const rng = createRng(options.seed ?? 73);

  const sx = start.col + 0.5;
  const sy = start.row + 0.5;
  const gx = goal.col + 0.5;
  const gy = goal.row + 0.5;

  const nodes: RRTNode[] = [{ x: sx, y: sy, parent: -1, cost: 0 }];
  let goalNodeIdx = -1;
  let bestGoalCost = Infinity;

  for (let iter = 0; iter < maxIter; iter += 1) {
    // 12% goal bias speeds convergence while preserving broad exploration
    const sampleX = rng() < 0.12 ? gx : rng() * cols;
    const sampleY = rng() < 0.12 ? gy : rng() * rows;

    let nearestIdx = 0;
    let nearestDist = Infinity;
    for (let i = 0; i < nodes.length; i += 1) {
      const d = Math.hypot(nodes[i].x - sampleX, nodes[i].y - sampleY);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    }

    const near = nodes[nearestIdx];
    const scale = nearestDist > stepSize ? stepSize / nearestDist : 1;
    const nx = near.x + (sampleX - near.x) * scale;
    const ny = near.y + (sampleY - near.y) * scale;

    if (!isSegmentCollisionFree(obstacles, near.x, near.y, nx, ny)) continue;

    // Choose best parent within rewireRadius
    let bestParent = nearestIdx;
    let bestCost = near.cost + Math.hypot(nx - near.x, ny - near.y);
    const neighborIndices: number[] = [];

    for (let i = 0; i < nodes.length; i += 1) {
      const d = Math.hypot(nodes[i].x - nx, nodes[i].y - ny);
      if (d <= rewireRadius) {
        neighborIndices.push(i);
        const candCost = nodes[i].cost + d;
        if (
          candCost < bestCost &&
          isSegmentCollisionFree(obstacles, nodes[i].x, nodes[i].y, nx, ny)
        ) {
          bestCost = candCost;
          bestParent = i;
        }
      }
    }

    const newIdx = nodes.length;
    nodes.push({ x: nx, y: ny, parent: bestParent, cost: bestCost });

    // Rewire nearby nodes if routing through newIdx lowers cost
    for (const ni of neighborIndices) {
      const d = Math.hypot(nodes[ni].x - nx, nodes[ni].y - ny);
      if (
        bestCost + d < nodes[ni].cost &&
        isSegmentCollisionFree(obstacles, nx, ny, nodes[ni].x, nodes[ni].y)
      ) {
        nodes[ni].parent = newIdx;
        nodes[ni].cost = bestCost + d;
      }
    }

    // Check connection to goal
    const dGoal = Math.hypot(gx - nx, gy - ny);
    if (
      dGoal <= stepSize * 1.25 &&
      isSegmentCollisionFree(obstacles, nx, ny, gx, gy)
    ) {
      const totalCost = bestCost + dGoal;
      if (totalCost < bestGoalCost) {
        bestGoalCost = totalCost;
        goalNodeIdx = nodes.length;
        nodes.push({ x: gx, y: gy, parent: newIdx, cost: totalCost });
      }
    }
  }

  if (goalNodeIdx === -1) {
    return { nodes, path: null, pathLength: 0 };
  }

  const path: Array<{ x: number; y: number }> = [];
  let cur = goalNodeIdx;
  while (cur !== -1) {
    path.push({ x: nodes[cur].x, y: nodes[cur].y });
    cur = nodes[cur].parent;
  }
  path.reverse();

  return { nodes, path, pathLength: bestGoalCost };
}
