import { wrapAngle } from "./rover";

export interface Point2D {
  x: number;
  y: number;
}

export interface CircleObstacle {
  x: number;
  y: number;
  r: number;
}

export interface FKResult {
  /** Joint positions [base, joint1, ..., endEffector]. Length = lengths.length + 1. */
  joints: Point2D[];
  endEffector: Point2D;
  endTheta: number;
}

export function forwardKinematics(
  anglesRad: readonly number[],
  lengths: readonly number[]
): FKResult {
  const joints: Point2D[] = [{ x: 0, y: 0 }];
  let x = 0;
  let y = 0;
  let cumulativeTheta = 0;

  for (let i = 0; i < lengths.length; i += 1) {
    cumulativeTheta += anglesRad[i] ?? 0;
    x += lengths[i] * Math.cos(cumulativeTheta);
    y += lengths[i] * Math.sin(cumulativeTheta);
    joints.push({ x, y });
  }

  return {
    joints,
    endEffector: { x, y },
    endTheta: wrapAngle(cumulativeTheta),
  };
}

export interface TwoLinkIKResult {
  angles: [number, number];
  reachable: boolean;
  /** Manipulability |det(J)| = l1 * l2 * |sin(theta2)|; approaches 0 at singularities. */
  manipulability: number;
  /** Ratio of current manipulability to maximum possible (0 = singular, 1 = optimal). */
  manipulabilityRatio: number;
}

export function solveTwoLinkAnalyticalIK(
  target: Point2D,
  l1: number,
  l2: number,
  branch: "elbow-up" | "elbow-down" = "elbow-down"
): TwoLinkIKResult {
  const dist = Math.hypot(target.x, target.y);
  const maxReach = l1 + l2;
  const minReach = Math.abs(l1 - l2);
  const reachable = dist <= maxReach + 1e-6 && dist >= minReach - 1e-6;

  // Clamp target radially into reachable annulus when outside workspace.
  let tx = target.x;
  let ty = target.y;
  if (dist > 1e-6) {
    const clampedDist = Math.max(minReach + 1e-5, Math.min(maxReach - 1e-5, dist));
    if (!reachable) {
      tx = (target.x / dist) * clampedDist;
      ty = (target.y / dist) * clampedDist;
    }
  } else {
    tx = minReach + 1e-4;
    ty = 0;
  }

  const r2 = tx * tx + ty * ty;
  const rawCos2 = (r2 - l1 * l1 - l2 * l2) / (2 * l1 * l2);
  const cos2 = Math.max(-1, Math.min(1, rawCos2));
  const sin2Mag = Math.sqrt(Math.max(0, 1 - cos2 * cos2));
  const sin2 = branch === "elbow-up" ? -sin2Mag : sin2Mag;

  const theta2 = Math.atan2(sin2, cos2);
  const k1 = l1 + l2 * cos2;
  const k2 = l2 * sin2;
  const theta1 = wrapAngle(Math.atan2(ty, tx) - Math.atan2(k2, k1));

  const manipulability = l1 * l2 * Math.abs(Math.sin(theta2));
  const maxManip = l1 * l2;

  return {
    angles: [theta1, wrapAngle(theta2)],
    reachable,
    manipulability,
    manipulabilityRatio: maxManip > 0 ? manipulability / maxManip : 0,
  };
}

/**
 * Computes the 2xN positional Jacobian J for an N-link planar arm:
 * row 0 = dx_e / dtheta_i = -(y_e - y_i)
 * row 1 = dy_e / dtheta_i =  (x_e - x_i)
 */
export function computePlanarJacobian(
  anglesRad: readonly number[],
  lengths: readonly number[]
): [number[], number[]] {
  const fk = forwardKinematics(anglesRad, lengths);
  const xe = fk.endEffector.x;
  const ye = fk.endEffector.y;
  const rowX: number[] = [];
  const rowY: number[] = [];

  for (let i = 0; i < lengths.length; i += 1) {
    const ji = fk.joints[i];
    rowX.push(-(ye - ji.y));
    rowY.push(xe - ji.x);
  }

  return [rowX, rowY];
}

export function distancePointToSegment(
  pt: Point2D,
  a: Point2D,
  b: Point2D
): { dist: number; closest: Point2D } {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const ab2 = abx * abx + aby * aby;
  if (ab2 < 1e-10) {
    return { dist: Math.hypot(pt.x - a.x, pt.y - a.y), closest: a };
  }
  const t = Math.max(
    0,
    Math.min(1, ((pt.x - a.x) * abx + (pt.y - a.y) * aby) / ab2)
  );
  const closest = { x: a.x + t * abx, y: a.y + t * aby };
  return { dist: Math.hypot(pt.x - closest.x, pt.y - closest.y), closest };
}

export function minArmClearance(
  anglesRad: readonly number[],
  lengths: readonly number[],
  obstacle: CircleObstacle
): number {
  const fk = forwardKinematics(anglesRad, lengths);
  let minDist = Infinity;
  for (let i = 0; i < lengths.length; i += 1) {
    const { dist } = distancePointToSegment(
      obstacle,
      fk.joints[i],
      fk.joints[i + 1]
    );
    const clearance = dist - obstacle.r;
    if (clearance < minDist) minDist = clearance;
  }
  return minDist;
}

export interface JacobianIKOptions {
  /** Damping factor lambda in Damped Least Squares J^T (J J^T + lambda^2 I)^-1. */
  damping?: number;
  /** Step gain in (0, 1]. */
  stepSize?: number;
  /** Clamp per-step joint change (rad). */
  maxDeltaRad?: number;
  /** Optional circular obstacle avoided via null-space projection (N >= 3). */
  obstacle?: CircleObstacle | null;
  /** Weight of null-space obstacle repulsion gradient. */
  nullSpaceGain?: number;
}

export interface JacobianStepResult {
  angles: number[];
  errorDist: number;
  maxJointDelta: number;
  /** Minimum singular value of J (near 0 at singularities). */
  minSingularValue: number;
}

export function stepDampedJacobianIK(
  anglesRad: readonly number[],
  lengths: readonly number[],
  target: Point2D,
  options: JacobianIKOptions = {}
): JacobianStepResult {
  const lambda = options.damping ?? 0.08;
  const stepSize = options.stepSize ?? 0.35;
  const maxDeltaRad = options.maxDeltaRad ?? 0.35;
  const nullSpaceGain = options.nullSpaceGain ?? 0.45;
  const n = lengths.length;

  const fk = forwardKinematics(anglesRad, lengths);
  const ex = target.x - fk.endEffector.x;
  const ey = target.y - fk.endEffector.y;

  const [jx, jy] = computePlanarJacobian(anglesRad, lengths);

  // Compute 2x2 matrix A = J * J^T
  let a00 = 0;
  let a01 = 0;
  let a11 = 0;
  for (let i = 0; i < n; i += 1) {
    a00 += jx[i] * jx[i];
    a01 += jx[i] * jy[i];
    a11 += jy[i] * jy[i];
  }

  // Minimum singular value of 2xN J via eigenvalues of 2x2 symmetric J J^T.
  const trace = a00 + a11;
  const disc = Math.sqrt(Math.max(0, (a00 - a11) * (a00 - a11) + 4 * a01 * a01));
  const minEig = Math.max(0, 0.5 * (trace - disc));
  const minSingularValue = Math.sqrt(minEig);

  // Invert (J J^T + lambda^2 I)
  const d00 = a00 + lambda * lambda;
  const d11 = a11 + lambda * lambda;
  const det = d00 * d11 - a01 * a01;
  const safeDet = Math.abs(det) < 1e-10 ? 1e-10 : det;

  const inv00 = d11 / safeDet;
  const inv01 = -a01 / safeDet;
  const inv11 = d00 / safeDet;

  // Primary task: dq_task = J^T * inv * e
  const vecX = inv00 * ex + inv01 * ey;
  const vecY = inv01 * ex + inv11 * ey;

  const dq: number[] = new Array(n).fill(0);
  for (let i = 0; i < n; i += 1) {
    dq[i] = stepSize * (jx[i] * vecX + jy[i] * vecY);
  }

  // Secondary null-space task: maximize clearance from obstacle without moving end-effector.
  if (options.obstacle && n >= 3) {
    const obs = options.obstacle;
    const eps = 1e-3;
    const baseClearance = minArmClearance(anglesRad, lengths, obs);
    // Activate avoidance smoothly when arm approaches within 0.65 m of obstacle surface.
    if (baseClearance < 0.65) {
      const grad: number[] = new Array(n).fill(0);
      for (let i = 0; i < n; i += 1) {
        const perturbed = anglesRad.slice();
        perturbed[i] += eps;
        const cPlus = minArmClearance(perturbed, lengths, obs);
        grad[i] = (cPlus - baseClearance) / eps;
      }

      // Project grad into null space: z_null = grad - J^+ (J * grad)
      let jgX = 0;
      let jgY = 0;
      for (let i = 0; i < n; i += 1) {
        jgX += jx[i] * grad[i];
        jgY += jy[i] * grad[i];
      }
      const pX = inv00 * jgX + inv01 * jgY;
      const pY = inv01 * jgX + inv11 * jgY;

      const weight = nullSpaceGain * Math.max(0.2, 0.7 - baseClearance);
      for (let i = 0; i < n; i += 1) {
        const jPlusJG = jx[i] * pX + jy[i] * pY;
        const nullComp = grad[i] - jPlusJG;
        dq[i] += weight * nullComp;
      }
    }
  }

  let maxJointDelta = 0;
  const nextAngles = anglesRad.map((ang, i) => {
    const clamped = Math.max(-maxDeltaRad, Math.min(maxDeltaRad, dq[i]));
    if (Math.abs(clamped) > maxJointDelta) {
      maxJointDelta = Math.abs(clamped);
    }
    return wrapAngle(ang + clamped);
  });

  const nextFk = forwardKinematics(nextAngles, lengths);
  return {
    angles: nextAngles,
    errorDist: Math.hypot(
      target.x - nextFk.endEffector.x,
      target.y - nextFk.endEffector.y
    ),
    maxJointDelta,
    minSingularValue,
  };
}
