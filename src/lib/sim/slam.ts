import { wrapAngle } from "./rover";
import { createRng, sampleGaussian } from "./sensors";

export interface Segment2D {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Pose2D {
  x: number;
  y: number;
  theta: number;
}

export interface LidarRay {
  angleWorld: number;
  distance: number;
  hit: boolean;
  hitX: number;
  hitY: number;
}

export const ROOM_W = 10.0;
export const ROOM_H = 7.0;
export const GRID_COLS = 40;
export const GRID_ROWS = 28;
export const CELL_SIZE = ROOM_W / GRID_COLS; // 0.25 m

/** Ground-truth room boundary plus two interior partition walls and a pillar. */
export const ROOM_WALLS: Segment2D[] = [
  // Outer rectangle
  { x1: 0.4, y1: 0.4, x2: 9.6, y2: 0.4 },
  { x1: 9.6, y1: 0.4, x2: 9.6, y2: 6.6 },
  { x1: 9.6, y1: 6.6, x2: 0.4, y2: 6.6 },
  { x1: 0.4, y1: 6.6, x2: 0.4, y2: 0.4 },
  // Interior L-wall
  { x1: 3.4, y1: 0.4, x2: 3.4, y2: 3.8 },
  { x1: 3.4, y1: 3.8, x2: 5.2, y2: 3.8 },
  // Interior box pillar on the right
  { x1: 6.6, y1: 2.2, x2: 7.8, y2: 2.2 },
  { x1: 7.8, y1: 2.2, x2: 7.8, y2: 4.5 },
  { x1: 7.8, y1: 4.5, x2: 6.6, y2: 4.5 },
  { x1: 6.6, y1: 4.5, x2: 6.6, y2: 2.2 },
];

export function raySegmentIntersection(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  seg: Segment2D
): number | null {
  const sx = seg.x2 - seg.x1;
  const sy = seg.y2 - seg.y1;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-9) return null;

  const qpx = seg.x1 - ox;
  const qpy = seg.y1 - oy;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;

  if (t >= 0 && u >= 0 && u <= 1) {
    return t;
  }
  return null;
}

export function castLidarScan(
  pose: Pose2D,
  walls: readonly Segment2D[] = ROOM_WALLS,
  numRays = 48,
  maxRange = 5.2
): LidarRay[] {
  const rays: LidarRay[] = [];
  for (let i = 0; i < numRays; i += 1) {
    const relAngle = (i / numRays) * Math.PI * 2;
    const angleWorld = wrapAngle(pose.theta + relAngle);
    const dx = Math.cos(angleWorld);
    const dy = Math.sin(angleWorld);

    let bestDist = maxRange;
    let hit = false;
    for (const wall of walls) {
      const d = raySegmentIntersection(pose.x, pose.y, dx, dy, wall);
      if (d !== null && d < bestDist) {
        bestDist = d;
        hit = true;
      }
    }
    rays.push({
      angleWorld,
      distance: bestDist,
      hit,
      hitX: pose.x + dx * bestDist,
      hitY: pose.y + dy * bestDist,
    });
  }
  return rays;
}

export function createEmptyLogOddsGrid(): Float32Array {
  return new Float32Array(GRID_COLS * GRID_ROWS);
}

export function logOddsToProb(l: number): number {
  return 1 / (1 + Math.exp(-l));
}

export function updateOccupancyGrid(
  grid: Float32Array,
  pose: Pose2D,
  rays: readonly LidarRay[]
): Float32Array {
  const next = new Float32Array(grid);
  const L_FREE = -0.32;
  const L_OCC = 0.85;
  const L_MIN = -4.0;
  const L_MAX = 4.0;

  const stepSize = CELL_SIZE * 0.45;

  for (const ray of rays) {
    const dx = Math.cos(ray.angleWorld);
    const dy = Math.sin(ray.angleWorld);
    const maxFreeDist = Math.max(0, ray.distance - CELL_SIZE * 0.45);
    const visited = new Set<number>();

    for (let d = 0; d < maxFreeDist; d += stepSize) {
      const wx = pose.x + dx * d;
      const wy = pose.y + dy * d;
      const col = Math.floor(wx / CELL_SIZE);
      const row = Math.floor(wy / CELL_SIZE);
      if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) continue;
      const idx = row * GRID_COLS + col;
      if (!visited.has(idx)) {
        visited.add(idx);
        next[idx] = Math.max(L_MIN, next[idx] + L_FREE);
      }
    }

    if (ray.hit) {
      const col = Math.floor(ray.hitX / CELL_SIZE);
      const row = Math.floor(ray.hitY / CELL_SIZE);
      if (col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS) {
        const idx = row * GRID_COLS + col;
        next[idx] = Math.min(L_MAX, next[idx] + L_OCC);
      }
    }
  }

  return next;
}

export interface SlamNode {
  pose: Pose2D;
  /** Local-frame LiDAR hit points captured at this pose. */
  localHits: Array<{ x: number; y: number }>;
}

export interface LoopClosureScenario {
  truePoses: Pose2D[];
  odomNodes: SlamNode[];
  optimizedNodes: SlamNode[];
  odomLoopGapM: number;
  optimizedLoopGapM: number;
}

const LOOP_ROOM: Segment2D[] = [
  { x1: 0.5, y1: 0.5, x2: 9.5, y2: 0.5 },
  { x1: 9.5, y1: 0.5, x2: 9.5, y2: 6.5 },
  { x1: 9.5, y1: 6.5, x2: 0.5, y2: 6.5 },
  { x1: 0.5, y1: 6.5, x2: 0.5, y2: 0.5 },
  // Center island so scans have rich geometry
  { x1: 3.5, y1: 2.3, x2: 6.5, y2: 2.3 },
  { x1: 6.5, y1: 2.3, x2: 6.5, y2: 4.7 },
  { x1: 6.5, y1: 4.7, x2: 3.5, y2: 4.7 },
  { x1: 3.5, y1: 4.7, x2: 3.5, y2: 2.3 },
];

export function buildLoopClosureScenario(
  driftSeverity = 1.0,
  seed = 19
): LoopClosureScenario {
  const rng = createRng(seed);

  // Waypoints forming a closed rectangular lap around the center island,
  // returning cleanly to the exact starting pose (2.0, 1.4, 0).
  const waypoints: Pose2D[] = [];
  const addSegment = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    steps: number,
    theta: number
  ) => {
    for (let i = 0; i < steps; i += 1) {
      const f = i / steps;
      waypoints.push({
        x: x0 + (x1 - x0) * f,
        y: y0 + (y1 - y0) * f,
        theta,
      });
    }
  };

  addSegment(2.0, 1.4, 8.0, 1.4, 6, 0);
  addSegment(8.0, 1.4, 8.0, 5.6, 5, Math.PI / 2);
  addSegment(8.0, 5.6, 2.0, 5.6, 6, Math.PI);
  addSegment(2.0, 5.6, 2.0, 1.4, 5, -Math.PI / 2);
  waypoints.push({ x: 2.0, y: 1.4, theta: 0 });

  // Capture ground-truth local-frame LiDAR hits at each waypoint.
  const localScans = waypoints.map((p) => {
    const rays = castLidarScan(p, LOOP_ROOM, 32, 6.0);
    return rays
      .filter((r) => r.hit)
      .map((r) => {
        const rel = wrapAngle(r.angleWorld - p.theta);
        return {
          x: r.distance * Math.cos(rel),
          y: r.distance * Math.sin(rel),
        };
      });
  });

  // Synthesize drifted odometry poses from noisy relative steps.
  const odomPoses: Pose2D[] = [{ ...waypoints[0] }];
  const yawBiasPerStep = 0.022 * driftSeverity;
  const scaleBias = 1 + 0.028 * driftSeverity;

  for (let i = 1; i < waypoints.length; i += 1) {
    const prevTrue = waypoints[i - 1];
    const curTrue = waypoints[i];
    const dxWorld = curTrue.x - prevTrue.x;
    const dyWorld = curTrue.y - prevTrue.y;
    const c = Math.cos(-prevTrue.theta);
    const s = Math.sin(-prevTrue.theta);
    // Relative displacement in previous body frame
    const relX = (c * dxWorld - s * dyWorld) * scaleBias;
    const relY = (s * dxWorld + c * dyWorld) * scaleBias;
    const relTheta =
      wrapAngle(curTrue.theta - prevTrue.theta) +
      yawBiasPerStep +
      sampleGaussian(rng, 0.004 * driftSeverity);

    const prevOdom = odomPoses[i - 1];
    const co = Math.cos(prevOdom.theta);
    const so = Math.sin(prevOdom.theta);
    odomPoses.push({
      x: prevOdom.x + co * relX - so * relY,
      y: prevOdom.y + so * relX + co * relY,
      theta: wrapAngle(prevOdom.theta + relTheta),
    });
  }

  const n = odomPoses.length;
  const first = odomPoses[0];
  const last = odomPoses[n - 1];
  const odomLoopGapM = Math.hypot(last.x - first.x, last.y - first.y);

  // Pose-graph loop closure relaxation:
  // Distribute accumulated heading error evenly across edges, recompute positions,
  // then distribute remaining position closure residual across edges (linear pose-graph solution).
  const totalThetaErr = wrapAngle(last.theta - first.theta);
  const correctedThetas = odomPoses.map((p, i) =>
    wrapAngle(p.theta - (i / (n - 1)) * totalThetaErr)
  );

  // Rebuild chain using rotated relative translations so orientation correction unwinds the arc.
  const rotatedPoses: Pose2D[] = [{ ...first }];
  for (let i = 1; i < n; i += 1) {
    const prevO = odomPoses[i - 1];
    const curO = odomPoses[i];
    const dx = curO.x - prevO.x;
    const dy = curO.y - prevO.y;
    const cPrev = Math.cos(-prevO.theta);
    const sPrev = Math.sin(-prevO.theta);
    const relX = cPrev * dx - sPrev * dy;
    const relY = sPrev * dx + cPrev * dy;

    const prevR = rotatedPoses[i - 1];
    const cr = Math.cos(prevR.theta);
    const sr = Math.sin(prevR.theta);
    rotatedPoses.push({
      x: prevR.x + cr * relX - sr * relY,
      y: prevR.y + sr * relX + cr * relY,
      theta: correctedThetas[i],
    });
  }

  const endAfterRot = rotatedPoses[n - 1];
  const resX = endAfterRot.x - first.x;
  const resY = endAfterRot.y - first.y;

  const optimizedPoses: Pose2D[] = rotatedPoses.map((p, i) => ({
    x: p.x - (i / (n - 1)) * resX,
    y: p.y - (i / (n - 1)) * resY,
    theta: p.theta,
  }));

  const optLast = optimizedPoses[n - 1];
  const optimizedLoopGapM = Math.hypot(optLast.x - first.x, optLast.y - first.y);

  return {
    truePoses: waypoints,
    odomNodes: odomPoses.map((pose, i) => ({ pose, localHits: localScans[i] })),
    optimizedNodes: optimizedPoses.map((pose, i) => ({
      pose,
      localHits: localScans[i],
    })),
    odomLoopGapM,
    optimizedLoopGapM,
  };
}

export function projectScansToWorld(
  nodes: readonly SlamNode[]
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (const node of nodes) {
    const c = Math.cos(node.pose.theta);
    const s = Math.sin(node.pose.theta);
    for (const h of node.localHits) {
      pts.push({
        x: node.pose.x + c * h.x - s * h.y,
        y: node.pose.y + s * h.x + c * h.y,
      });
    }
  }
  return pts;
}
