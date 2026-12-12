export interface RoverParams {
  /** Commanded forward speed in m/s. */
  speed: number;
  /** Commanded open-loop run duration in seconds. */
  duration: number;
  /** Toggle between ideal noiseless floor and realistic floor disturbances. */
  realFloor: boolean;
  /** Fractional right-wheel lag (e.g. 0.04 means right wheel runs 4% slower). */
  motorMismatch: number;
  /** Fractional surface slip (0 to 0.25). */
  wheelSlip: number;
  /** When true, switches from open-loop timer to closed-loop target tracking. */
  closedLoop: boolean;
}

export interface RoverPoint {
  x: number;
  y: number;
}

export interface RoverState {
  x: number;
  y: number;
  theta: number;
  t: number;
  done: boolean;
  trail: RoverPoint[];
}

export const ROVER_START: RoverPoint = { x: 0.8, y: 0 };
export const ROVER_TARGET: RoverPoint = { x: 7.8, y: 0 };
export const ROVER_TARGET_RADIUS = 0.55;
const WHEELBASE = 0.36;
const MAX_CLOSED_LOOP_TIME = 12;

export const DEFAULT_ROVER_PARAMS: RoverParams = {
  speed: 2.0,
  duration: 3.5,
  realFloor: false,
  motorMismatch: 0.045,
  wheelSlip: 0.1,
  closedLoop: false,
};

export function wrapAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

export function createInitialRoverState(): RoverState {
  return {
    x: ROVER_START.x,
    y: ROVER_START.y,
    theta: 0,
    t: 0,
    done: false,
    trail: [{ x: ROVER_START.x, y: ROVER_START.y }],
  };
}

export function distanceToTarget(state: Pick<RoverState, "x" | "y">): number {
  return Math.hypot(ROVER_TARGET.x - state.x, ROVER_TARGET.y - state.y);
}

export function isOnTargetPad(state: Pick<RoverState, "x" | "y">): boolean {
  return distanceToTarget(state) <= ROVER_TARGET_RADIUS;
}

export function stepRover(
  state: RoverState,
  params: RoverParams,
  dt: number
): RoverState {
  if (state.done || dt <= 0) return state;

  let vLeft = params.speed;
  let vRight = params.speed;
  let nextDone = false;

  if (params.closedLoop) {
    const dx = ROVER_TARGET.x - state.x;
    const dy = ROVER_TARGET.y - state.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= 0.12 || state.t >= MAX_CLOSED_LOOP_TIME) {
      return { ...state, done: true };
    }

    const desiredHeading = Math.atan2(dy, dx);
    const headingError = wrapAngle(desiredHeading - state.theta);
    const forwardCmd = Math.min(params.speed, Math.max(0.35, dist * 1.6));
    const omegaCmd = Math.max(-3.0, Math.min(3.0, 2.8 * headingError));
    const halfDiff = (omegaCmd * WHEELBASE) / 2;
    vLeft = forwardCmd - halfDiff;
    vRight = forwardCmd + halfDiff;
  } else {
    if (state.t >= params.duration) {
      return { ...state, done: true };
    }
    if (state.t + dt >= params.duration) {
      nextDone = true;
    }
  }

  let effectiveLeft = vLeft;
  let effectiveRight = vRight;
  let bumpYawRate = 0;

  if (params.realFloor) {
    // Right motor slightly weaker than left motor (common DC gearmotor variance).
    effectiveRight *= 1 - params.motorMismatch;
    // Uniform traction loss from dusty or slick flooring.
    const slipScale = 1 - params.wheelSlip;
    effectiveLeft *= slipScale;
    effectiveRight *= slipScale;
    // Deterministic floor seam around x = 3.0 m that nudges heading.
    if (state.x >= 2.7 && state.x <= 3.35) {
      bumpYawRate = -0.45 * (0.4 + params.wheelSlip * 4);
    }
  }

  const effectiveDt =
    !params.closedLoop && state.t + dt > params.duration
      ? Math.max(0, params.duration - state.t)
      : dt;

  const linearVel = 0.5 * (effectiveLeft + effectiveRight);
  const angularVel =
    (effectiveRight - effectiveLeft) / WHEELBASE + bumpYawRate;

  const nextTheta = wrapAngle(state.theta + angularVel * effectiveDt);
  const midTheta = state.theta + 0.5 * angularVel * effectiveDt;
  const nextX = state.x + linearVel * Math.cos(midTheta) * effectiveDt;
  const nextY = state.y + linearVel * Math.sin(midTheta) * effectiveDt;
  const nextT = state.t + effectiveDt;

  const last = state.trail[state.trail.length - 1];
  const shouldAppend =
    !last || Math.hypot(nextX - last.x, nextY - last.y) >= 0.08 || nextDone;

  return {
    x: nextX,
    y: nextY,
    theta: nextTheta,
    t: nextT,
    done: nextDone,
    trail: shouldAppend
      ? [...state.trail, { x: nextX, y: nextY }]
      : state.trail,
  };
}

export function simulateRover(
  params: RoverParams,
  maxTime = 12,
  dt = 1 / 60
): RoverState {
  let state = createInitialRoverState();
  const maxSteps = Math.ceil(maxTime / dt);
  for (let i = 0; i < maxSteps && !state.done; i += 1) {
    state = stepRover(state, params, dt);
  }
  return state;
}
