export type PolicyKind = "nominal" | "randomized";

export interface CartPoleParams {
  policy: PolicyKind;
  /** Multiplier on nominal pole + cart mass (0.6 to 1.6). */
  massScale: number;
  /** Rail viscous friction coefficient (0.02 to 0.7). */
  friction: number;
  /** Control/sensor latency in milliseconds (0 to 90 ms). */
  latencyMs: number;
  /** Initial angular perturbation in radians. */
  initialAngleRad: number;
}

export interface CartPoleState {
  x: number;
  v: number;
  theta: number; // 0 = straight up, positive = leaning right
  omega: number;
  t: number;
  force: number;
  fallen: boolean;
  /** Ring buffer of delayed state vectors [x, v, theta, omega]. */
  stateBuffer: Array<[number, number, number, number]>;
}

export const CART_LIMIT = 2.4;
export const FALL_ANGLE_RAD = 0.65; // ~37 deg
const PHYSICS_SUBSTEP = 0.004;

export const DEFAULT_CART_POLE_PARAMS: CartPoleParams = {
  policy: "nominal",
  massScale: 1.0,
  friction: 0.05,
  latencyMs: 0,
  initialAngleRad: 0.14,
};

export const REAL_HARDWARE_SHIFT: Omit<CartPoleParams, "policy"> = {
  massScale: 1.25,
  friction: 0.35,
  latencyMs: 72,
  initialAngleRad: 0.14,
};

/**
 * Feedback policy gains u = k_x*x + k_v*v + k_th*theta + k_w*omega.
 * - "nominal": aggressive high-gain LQR-like policy tuned tightly to zero-delay nominal physics.
 *   Snappy at 0 ms delay, yet its high angular-rate gain goes phase-unstable under 60+ ms delay.
 * - "randomized": conservative, high-phase-margin policy trained across randomized masses,
 *   friction, and 0-80 ms delays. Slightly gentler at nominal, survives real-world shifts.
 */
function computePolicyForce(
  policy: PolicyKind,
  s: readonly [number, number, number, number]
): number {
  const [x, v, theta, omega] = s;
  let raw: number;
  if (policy === "nominal") {
    raw = 50 * x + 14 * v + 190 * theta + 22 * omega;
  } else {
    raw = 2.2 * x + 4.4 * v + 32 * theta + 8.8 * omega;
  }
  return Math.max(-45, Math.min(45, raw));
}

export function createInitialCartPoleState(
  params: CartPoleParams = DEFAULT_CART_POLE_PARAMS
): CartPoleState {
  const initVec: [number, number, number, number] = [
    0,
    0,
    params.initialAngleRad,
    0,
  ];
  return {
    x: 0,
    v: 0,
    theta: params.initialAngleRad,
    omega: 0,
    t: 0,
    force: 0,
    fallen: false,
    stateBuffer: [initVec],
  };
}

export function stepCartPole(
  state: CartPoleState,
  params: CartPoleParams,
  dt: number
): CartPoleState {
  if (state.fallen || dt <= 0) return state;

  let { x, v, theta, omega, t, force } = state;
  let fallen = false;

  const substeps = Math.max(1, Math.ceil(dt / PHYSICS_SUBSTEP));
  const h = dt / substeps;
  const delaySteps = Math.max(0, Math.round(params.latencyMs / 1000 / h));
  const maxBuf = Math.max(delaySteps + 2, 2);
  const buffer = state.stateBuffer.slice();

  const mc = 1.0 * params.massScale;
  const mp = 0.22 * params.massScale;
  const totalMass = mc + mp;
  const halfLen = 0.55;
  const poleMassLen = mp * halfLen;
  const g = 9.81;

  for (let i = 0; i < substeps; i += 1) {
    buffer.push([x, v, theta, omega]);
    while (buffer.length > maxBuf) {
      buffer.shift();
    }

    const readIdx = Math.max(0, buffer.length - 1 - delaySteps);
    force = computePolicyForce(params.policy, buffer[readIdx]);

    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    const netHorizontal = force - params.friction * v;
    const temp = (netHorizontal + poleMassLen * omega * omega * sinT) / totalMass;
    const thetaAcc =
      (g * sinT - cosT * temp) /
      (halfLen * (4 / 3 - (mp * cosT * cosT) / totalMass));
    const xAcc = temp - (poleMassLen * thetaAcc * cosT) / totalMass;

    v += xAcc * h;
    x += v * h;
    omega += thetaAcc * h;
    theta += omega * h;
    t += h;

    if (Math.abs(theta) > FALL_ANGLE_RAD || Math.abs(x) > CART_LIMIT) {
      fallen = true;
      break;
    }
  }

  return {
    x,
    v,
    theta,
    omega,
    t,
    force,
    fallen,
    stateBuffer: buffer,
  };
}

export function simulateCartPole(
  overrides: Partial<CartPoleParams>,
  seconds = 6.0,
  dt = 1 / 60
): CartPoleState {
  const params = { ...DEFAULT_CART_POLE_PARAMS, ...overrides };
  let state = createInitialCartPoleState(params);
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps && !state.fallen; i += 1) {
    state = stepCartPole(state, params, dt);
  }
  return state;
}

export interface RewardWeights {
  /** Reward per meter of forward progress. */
  forwardWeight: number;
  /** Reward per second spent upright. */
  uprightWeight: number;
  /** Penalty per unit of torque energy burned. */
  energyPenalty: number;
  /** Flat survival bonus per second alive. */
  aliveBonus: number;
}

export type WalkerBehaviorId =
  | "faceplant"
  | "statue"
  | "flailer"
  | "balanced";

export interface WalkerBehaviorProfile {
  id: WalkerBehaviorId;
  name: string;
  tagline: string;
  /** Mean forward velocity during active seconds (m/s). */
  forwardSpeed: number;
  /** Uprightness score in [0, 1]. */
  uprightness: number;
  /** Energy expenditure rate (units/s). */
  energyRate: number;
  /** Survival duration in seconds (max 10 s). */
  survivalSec: number;
  /** Whether this counts as a genuine walking gait or a reward hack. */
  isHack: boolean;
}

export const WALKER_BEHAVIORS: readonly WalkerBehaviorProfile[] = [
  {
    id: "faceplant",
    name: "Faceplant Lunger",
    tagline: "Dives head-first forward at maximum speed to harvest velocity points before crashing.",
    forwardSpeed: 4.8,
    uprightness: 0.15,
    energyRate: 3.0,
    survivalSec: 1.6,
    isHack: true,
  },
  {
    id: "statue",
    name: "Frozen Statue",
    tagline: "Locks every joint upright and refuses to step—collects survival bonuses with zero energy cost.",
    forwardSpeed: 0.0,
    uprightness: 1.0,
    energyRate: 0.1,
    survivalSec: 10.0,
    isHack: true,
  },
  {
    id: "flailer",
    name: "Violent Hopper",
    tagline: "Sprints forward with erratic, high-torque kicks that would overheat real motors.",
    forwardSpeed: 2.8,
    uprightness: 0.72,
    energyRate: 7.5,
    survivalSec: 8.5,
    isHack: true,
  },
  {
    id: "balanced",
    name: "Balanced Walker",
    tagline: "Steady upright stride with smooth, hardware-safe joint torques.",
    forwardSpeed: 1.9,
    uprightness: 0.94,
    energyRate: 1.6,
    survivalSec: 10.0,
    isHack: false,
  },
];

export const DEFAULT_REWARD_WEIGHTS: RewardWeights = {
  forwardWeight: 3.5,
  uprightWeight: 0.2,
  energyPenalty: 0.05,
  aliveBonus: 0.1,
};

export interface ScoredBehavior {
  profile: WalkerBehaviorProfile;
  totalReward: number;
  forwardTerm: number;
  uprightTerm: number;
  energyTerm: number;
  aliveTerm: number;
}

/**
 * Evaluates all candidate walker behaviors under the reader's reward weights
 * and returns them scored alongside the winning policy RL would converge to.
 */
export function evaluateRewardShaping(weights: RewardWeights): {
  scored: ScoredBehavior[];
  winner: ScoredBehavior;
} {
  const scored: ScoredBehavior[] = WALKER_BEHAVIORS.map((profile) => {
    // Faceplant exploits peak burst speed bonus if alive/upright weights are tiny.
    const distanceM = profile.forwardSpeed * profile.survivalSec;
    const burstBonus =
      profile.id === "faceplant" ? weights.forwardWeight * 10.0 : 0;
    const forwardTerm = weights.forwardWeight * distanceM + burstBonus;
    const uprightTerm =
      weights.uprightWeight * profile.uprightness * profile.survivalSec;
    const energyTerm =
      -weights.energyPenalty * profile.energyRate * profile.survivalSec;
    const aliveTerm = weights.aliveBonus * profile.survivalSec;

    return {
      profile,
      totalReward: forwardTerm + uprightTerm + energyTerm + aliveTerm,
      forwardTerm,
      uprightTerm,
      energyTerm,
      aliveTerm,
    };
  });

  let winner = scored[0];
  for (const s of scored) {
    if (s.totalReward > winner.totalReward) {
      winner = s;
    }
  }

  return { scored, winner };
}
