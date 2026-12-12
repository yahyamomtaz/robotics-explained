export interface BangBangParams {
  targetX: number;
  mass: number;
  damping: number;
  maxForce: number;
  /** Discrete controller sample period in seconds. */
  controlDt: number;
  /** Position deadband radius in meters where actuator commands 0 N. */
  deadband: number;
  /** External constant disturbance force (e.g. slope or wind) in Newtons. */
  disturbanceForce: number;
}

export interface BangBangSample {
  t: number;
  x: number;
  u: number;
}

export interface BangBangState {
  x: number;
  v: number;
  t: number;
  /** Currently held actuator force command in Newtons. */
  u: number;
  /** Time remaining until next controller tick. */
  timeToNextTick: number;
  /** Number of times position crossed targetX after initial arrival. */
  crossings: number;
  hasReachedTarget: boolean;
  history: BangBangSample[];
}

export const BANGBANG_START_X = 1.0;
const PHYSICS_SUBSTEP = 0.004;
const MAX_HISTORY_POINTS = 360;

export const DEFAULT_BANGBANG_PARAMS: BangBangParams = {
  targetX: 6.5,
  mass: 1.2,
  damping: 0.45,
  maxForce: 6.0,
  controlDt: 0.05,
  deadband: 0.0,
  disturbanceForce: 0.0,
};

export function computeBangBangCommand(
  error: number,
  maxForce: number,
  deadband: number
): number {
  if (error > deadband) return maxForce;
  if (error < -deadband) return -maxForce;
  return 0;
}

export function createInitialBangBangState(
  params: BangBangParams = DEFAULT_BANGBANG_PARAMS
): BangBangState {
  const initialCommand = computeBangBangCommand(
    params.targetX - BANGBANG_START_X,
    params.maxForce,
    params.deadband
  );
  return {
    x: BANGBANG_START_X,
    v: 0,
    t: 0,
    u: initialCommand,
    timeToNextTick: params.controlDt,
    crossings: 0,
    hasReachedTarget: false,
    history: [{ t: 0, x: BANGBANG_START_X, u: initialCommand }],
  };
}

export function stepBangBang(
  state: BangBangState,
  params: BangBangParams,
  dt: number
): BangBangState {
  if (dt <= 0) return state;

  let x = state.x;
  let v = state.v;
  let t = state.t;
  let u = state.u;
  let timeToNextTick = state.timeToNextTick;
  let crossings = state.crossings;
  let hasReachedTarget = state.hasReachedTarget;

  const substeps = Math.max(1, Math.ceil(dt / PHYSICS_SUBSTEP));
  const h = dt / substeps;

  for (let i = 0; i < substeps; i += 1) {
    timeToNextTick -= h;
    if (timeToNextTick <= 1e-9) {
      u = computeBangBangCommand(
        params.targetX - x,
        params.maxForce,
        params.deadband
      );
      timeToNextTick += params.controlDt;
    }

    const prevError = params.targetX - x;
    const netForce = u + params.disturbanceForce - params.damping * v;
    const acc = netForce / params.mass;
    v += acc * h;
    x += v * h;
    t += h;

    // Clamp cart to physical rail ends [-1.0, 10.0].
    if (x < -1.0) {
      x = -1.0;
      if (v < 0) v = 0;
    } else if (x > 10.0) {
      x = 10.0;
      if (v > 0) v = 0;
    }

    const nextError = params.targetX - x;
    if (
      (prevError > 0 && nextError <= 0) ||
      (prevError < 0 && nextError >= 0)
    ) {
      if (hasReachedTarget) {
        crossings += 1;
      } else {
        hasReachedTarget = true;
      }
    }
  }

  const last = state.history[state.history.length - 1];
  let history = state.history;
  if (!last || t - last.t >= 0.035) {
    history = [...state.history, { t, x, u }];
    if (history.length > MAX_HISTORY_POINTS) {
      history = history.slice(history.length - MAX_HISTORY_POINTS);
    }
  }

  return {
    x,
    v,
    t,
    u,
    timeToNextTick,
    crossings,
    hasReachedTarget,
    history,
  };
}
