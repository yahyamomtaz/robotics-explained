import { wrapAngle } from "./rover";

export interface ArmDynamicsParams {
  l1: number;
  l2: number;
  m1: number;
  m2: number;
  /** Payload mass attached to end-effector in kg. */
  payloadMass: number;
  gravity: number;
  damping: number;
  /** Desired joint angles in radians. */
  targetQ1: number;
  targetQ2: number;
  kp: number;
  kd: number;
  /** Maximum torque per joint in N*m. */
  maxTorque: number;
  /** Feedforward gravity compensation (+g(q)). */
  gravityComp: boolean;
}

export interface ArmDynamicsState {
  q1: number;
  q2: number;
  dq1: number;
  dq2: number;
  tau1: number;
  tau2: number;
  grav1: number;
  grav2: number;
  t: number;
  tipErrorM: number;
}

export const DEFAULT_ARM_DYNAMICS_PARAMS: ArmDynamicsParams = {
  l1: 1.0,
  l2: 0.9,
  m1: 1.4,
  m2: 1.0,
  payloadMass: 2.0,
  gravity: 9.81,
  damping: 0.6,
  targetQ1: 0.15, // Nearly horizontal (maximum gravity lever arm!)
  targetQ2: 0.05,
  kp: 38.0,
  kd: 11.0,
  maxTorque: 95.0,
  gravityComp: false,
};

export function createInitialArmDynamicsState(
  params: ArmDynamicsParams = DEFAULT_ARM_DYNAMICS_PARAMS
): ArmDynamicsState {
  return {
    q1: params.targetQ1,
    q2: params.targetQ2,
    dq1: 0,
    dq2: 0,
    tau1: 0,
    tau2: 0,
    grav1: 0,
    grav2: 0,
    t: 0,
    tipErrorM: 0,
  };
}

/**
 * Computes exact gravitational torque vector g(q) for a 2-link planar arm
 * with mass lumped at link midpoints plus end-effector payloadMass.
 * Angle 0 = horizontal right (+X), +pi/2 = straight up (+Y).
 */
export function computeGravityTorques(
  q1: number,
  q2: number,
  params: Pick<
    ArmDynamicsParams,
    "l1" | "l2" | "m1" | "m2" | "payloadMass" | "gravity"
  >
): [number, number] {
  const { l1, l2, m1, m2, payloadMass, gravity } = params;
  const c1 = Math.cos(q1);
  const c12 = Math.cos(q1 + q2);

  const g2 = (0.5 * m2 + payloadMass) * l2 * gravity * c12;
  const g1 = (0.5 * m1 + m2 + payloadMass) * l1 * gravity * c1 + g2;
  return [g1, g2];
}

export function armTipPosition(
  q1: number,
  q2: number,
  l1: number,
  l2: number
): { x: number; y: number } {
  return {
    x: l1 * Math.cos(q1) + l2 * Math.cos(q1 + q2),
    y: l1 * Math.sin(q1) + l2 * Math.sin(q1 + q2),
  };
}

/**
 * Steps 2-link planar manipulator Lagrangian dynamics:
 * M(q) ddq + C(q, dq) dq + g(q) + damping * dq = tau
 * using fixed substeps for numerical stability.
 */
export function stepArmDynamics(
  state: ArmDynamicsState,
  params: ArmDynamicsParams,
  dt: number
): ArmDynamicsState {
  if (dt <= 0) return state;

  let { q1, q2, dq1, dq2, t } = state;
  let tau1 = state.tau1;
  let tau2 = state.tau2;
  let grav1 = state.grav1;
  let grav2 = state.grav2;

  const substeps = Math.max(1, Math.ceil(dt / 0.002));
  const h = dt / substeps;
  const { l1, l2, m1, m2, payloadMass, damping, kp, kd, maxTorque } = params;

  const m2Eff = m2 + payloadMass;
  // Effective center-of-mass distance along link 2 combining link2 and tip payload
  const lc2 = ((0.5 * m2 + payloadMass) * l2) / m2Eff;
  const i1 = (1 / 12) * m1 * l1 * l1;
  const i2 = (1 / 12) * m2 * l2 * l2 + payloadMass * (l2 - lc2) * (l2 - lc2);

  for (let i = 0; i < substeps; i += 1) {
    const [g1, g2] = computeGravityTorques(q1, q2, params);
    grav1 = g1;
    grav2 = g2;

    const e1 = wrapAngle(params.targetQ1 - q1);
    const e2 = wrapAngle(params.targetQ2 - q2);

    const rawTau1 = kp * e1 - kd * dq1 + (params.gravityComp ? g1 : 0);
    const rawTau2 = kp * e2 - kd * dq2 + (params.gravityComp ? g2 : 0);

    tau1 = Math.max(-maxTorque, Math.min(maxTorque, rawTau1));
    tau2 = Math.max(-maxTorque, Math.min(maxTorque, rawTau2));

    const c2 = Math.cos(q2);
    const s2 = Math.sin(q2);

    // 2x2 inertia matrix M(q)
    const m11 =
      i1 + i2 + 0.25 * m1 * l1 * l1 + m2Eff * (l1 * l1 + lc2 * lc2 + 2 * l1 * lc2 * c2);
    const m12 = i2 + m2Eff * (lc2 * lc2 + l1 * lc2 * c2);
    const m22 = i2 + m2Eff * lc2 * lc2;

    // Coriolis & centrifugal terms
    const hCor = -m2Eff * l1 * lc2 * s2;
    const cor1 = hCor * (2 * dq1 * dq2 + dq2 * dq2);
    const cor2 = -hCor * dq1 * dq1;

    const rhs1 = tau1 - cor1 - g1 - damping * dq1;
    const rhs2 = tau2 - cor2 - g2 - damping * dq2;

    const det = m11 * m22 - m12 * m12;
    const ddq1 = (m22 * rhs1 - m12 * rhs2) / det;
    const ddq2 = (-m12 * rhs1 + m11 * rhs2) / det;

    dq1 += ddq1 * h;
    dq2 += ddq2 * h;
    q1 = wrapAngle(q1 + dq1 * h);
    q2 = wrapAngle(q2 + dq2 * h);
    t += h;
  }

  const tip = armTipPosition(q1, q2, l1, l2);
  const targetTip = armTipPosition(params.targetQ1, params.targetQ2, l1, l2);
  const tipErrorM = Math.hypot(targetTip.x - tip.x, targetTip.y - tip.y);

  return { q1, q2, dq1, dq2, tau1, tau2, grav1, grav2, t, tipErrorM };
}

export function simulateArmDynamics(
  overrides: Partial<ArmDynamicsParams>,
  seconds = 4.0,
  dt = 1 / 60
): ArmDynamicsState {
  const params = { ...DEFAULT_ARM_DYNAMICS_PARAMS, ...overrides };
  let state = createInitialArmDynamicsState(params);
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i += 1) {
    state = stepArmDynamics(state, params, dt);
  }
  return state;
}

export interface GraspParams {
  /** Normal squeeze force applied by each opposing finger in Newtons. */
  squeezeForceN: number;
  /** Coulomb friction coefficient mu in [0.1, 1.0]. */
  frictionMu: number;
  /** Block mass in kg. */
  blockMassKg: number;
  /** Vertical offset between pinch line and block center of mass in meters (-0.08 to +0.08). */
  comOffsetM: number;
  /** Finger contact patch half-radius in meters (provides torsional friction resistance). */
  fingerPatchM: number;
}

export type GraspOutcome = "stable" | "slip" | "rotate";

export interface GraspAnalysis {
  outcome: GraspOutcome;
  weightN: number;
  maxFrictionForceN: number;
  verticalSafetyFactor: number;
  gravityTorqueNm: number;
  maxResistTorqueNm: number;
  /** Half-angle of Coulomb friction cone atan(mu) in degrees. */
  coneHalfAngleDeg: number;
}

export const DEFAULT_GRASP_PARAMS: GraspParams = {
  squeezeForceN: 16,
  frictionMu: 0.45,
  blockMassKg: 1.0,
  comOffsetM: 0.0,
  fingerPatchM: 0.025,
};

export function evaluateParallelGrasp(params: GraspParams): GraspAnalysis {
  const g = 9.81;
  const weightN = params.blockMassKg * g;
  // Two opposing fingers each contribute up to mu * F_n upward static friction
  const maxFrictionForceN = 2 * params.frictionMu * params.squeezeForceN;
  const verticalSafetyFactor = weightN > 0 ? maxFrictionForceN / weightN : Infinity;

  // Off-center grasp generates a gravitational torque around the pinch axis
  const gravityTorqueNm = weightN * Math.abs(params.comOffsetM);
  // Soft finger pad torsional resistance scales with friction force and contact patch radius
  const maxResistTorqueNm =
    0.75 * maxFrictionForceN * Math.max(0.005, params.fingerPatchM);

  const coneHalfAngleDeg = (Math.atan(params.frictionMu) * 180) / Math.PI;

  let outcome: GraspOutcome = "stable";
  if (maxFrictionForceN < weightN) {
    outcome = "slip";
  } else if (gravityTorqueNm > maxResistTorqueNm) {
    outcome = "rotate";
  }

  return {
    outcome,
    weightN,
    maxFrictionForceN,
    verticalSafetyFactor,
    gravityTorqueNm,
    maxResistTorqueNm,
    coneHalfAngleDeg,
  };
}
