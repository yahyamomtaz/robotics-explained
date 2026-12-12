export interface PidDroneParams {
  /** Desired hover altitude in meters. */
  targetY: number;
  /** Proportional gain (N / m). */
  kp: number;
  /** Integral gain (N / (m * s)). */
  ki: number;
  /** Derivative gain (N * s / m). */
  kd: number;
  /** Drone mass in kg. */
  mass: number;
  /** Gravitational acceleration in m/s^2. */
  gravity: number;
  /** Aerodynamic vertical drag in N*s/m. */
  drag: number;
  /** Maximum upward rotor thrust in Newtons. */
  maxThrust: number;
  /** Constant downward/upward wind force in Newtons. */
  windForce: number;
  /** Enable anti-windup clamping when actuator saturates. */
  antiWindup: boolean;
  /** Sensor latency in milliseconds (0 to 200 ms). */
  latencyMs: number;
  /** Pin the drone below setpoint for the first `pinDuration` seconds (for WindupTrap). */
  pinDuration: number;
  /** Altitude cap while pinned in meters. */
  pinCeilingY: number;
}

export interface DroneSample {
  t: number;
  y: number;
  thrust: number;
  integralTerm: number;
}

export interface PidDroneState {
  y: number;
  v: number;
  t: number;
  integral: number;
  /** Delayed altitude measurements ring buffer sampled at PHYSICS_SUBSTEP. */
  sensorBuffer: number[];
  lastMeasuredY: number;
  lastError: number;
  thrust: number;
  pTerm: number;
  iTerm: number;
  dTerm: number;
  saturated: boolean;
  pinned: boolean;
  maxY: number;
  /** First time error stayed within ±0.12 m for 0.4 s, or null if not yet settled. */
  settledAt: number | null;
  withinBandSeconds: number;
  history: DroneSample[];
}

export const DRONE_START_Y = 0.4;
export const DRONE_MIN_Y = 0.0;
export const DRONE_MAX_Y = 5.5;
const PHYSICS_SUBSTEP = 0.005; // 200 Hz internal physics
const MAX_HISTORY_POINTS = 400;

export const DEFAULT_PID_DRONE_PARAMS: PidDroneParams = {
  targetY: 3.0,
  kp: 12.0,
  ki: 4.5,
  kd: 6.5,
  mass: 1.0,
  gravity: 9.81,
  drag: 0.4,
  maxThrust: 26.0,
  windForce: 0.0,
  antiWindup: true,
  latencyMs: 0,
  pinDuration: 0,
  pinCeilingY: 1.2,
};

/** Snappy, well-damped hover gains at 0 ms that go unstable above ~110 ms latency. */
export const LATENCY_DEMO_PARAMS: PidDroneParams = {
  ...DEFAULT_PID_DRONE_PARAMS,
  kp: 36.0,
  ki: 10.0,
  kd: 11.5,
  maxThrust: 42.0,
  latencyMs: 0,
};

export function createInitialPidDroneState(
  params: PidDroneParams = DEFAULT_PID_DRONE_PARAMS
): PidDroneState {
  const initialError = params.targetY - DRONE_START_Y;
  return {
    y: DRONE_START_Y,
    v: 0,
    t: 0,
    integral: 0,
    sensorBuffer: [DRONE_START_Y],
    lastMeasuredY: DRONE_START_Y,
    lastError: initialError,
    thrust: 0,
    pTerm: params.kp * initialError,
    iTerm: 0,
    dTerm: 0,
    saturated: false,
    pinned: params.pinDuration > 0,
    maxY: DRONE_START_Y,
    settledAt: null,
    withinBandSeconds: 0,
    history: [{ t: 0, y: DRONE_START_Y, thrust: 0, integralTerm: 0 }],
  };
}

export function computeOvershootPercent(
  state: Pick<PidDroneState, "maxY">,
  targetY: number,
  startY = DRONE_START_Y
): number {
  const step = targetY - startY;
  if (step <= 0) return 0;
  const excess = Math.max(0, state.maxY - targetY);
  return (excess / step) * 100;
}

export function stepPidDrone(
  state: PidDroneState,
  params: PidDroneParams,
  dt: number
): PidDroneState {
  if (dt <= 0) return state;

  let y = state.y;
  let v = state.v;
  let t = state.t;
  let integral = state.integral;
  let lastMeasuredY = state.lastMeasuredY;
  let lastError = state.lastError;
  let thrust = state.thrust;
  let pTerm = state.pTerm;
  let iTerm = state.iTerm;
  let dTerm = state.dTerm;
  let saturated = state.saturated;
  let pinned = state.pinned;
  let maxY = state.maxY;
  let settledAt = state.settledAt;
  let withinBandSeconds = state.withinBandSeconds;

  const substeps = Math.max(1, Math.ceil(dt / PHYSICS_SUBSTEP));
  const h = dt / substeps;

  const buffer = state.sensorBuffer.slice();
  const delaySteps = Math.max(0, Math.round(params.latencyMs / 1000 / h));
  const maxBufferLen = Math.max(delaySteps + 2, 2);

  for (let i = 0; i < substeps; i += 1) {
    buffer.push(y);
    while (buffer.length > maxBufferLen) {
      buffer.shift();
    }

    const readIdx = Math.max(0, buffer.length - 1 - delaySteps);
    const measuredY = buffer[readIdx];
    const error = params.targetY - measuredY;
    const measuredVel = (measuredY - lastMeasuredY) / h;

    // Derivative-on-measurement avoids derivative kick when target changes.
    pTerm = params.kp * error;
    dTerm = -params.kd * measuredVel;

    const candidateIntegral = integral + error * h;
    const rawUnsaturated = pTerm + params.ki * candidateIntegral + dTerm;
    const isSatHigh = rawUnsaturated > params.maxThrust;
    const isSatLow = rawUnsaturated < 0;
    saturated = isSatHigh || isSatLow;

    // Anti-windup: stop integrating in the direction that pushes deeper into saturation.
    const wouldWorsenSaturation =
      (isSatHigh && error > 0) || (isSatLow && error < 0);

    if (!params.antiWindup || !wouldWorsenSaturation) {
      integral = candidateIntegral;
    }

    iTerm = params.ki * integral;
    const rawOutput = pTerm + iTerm + dTerm;
    thrust = Math.max(0, Math.min(params.maxThrust, rawOutput));

    const netForce =
      thrust - params.mass * params.gravity + params.windForce - params.drag * v;
    const acc = netForce / params.mass;

    v += acc * h;
    y += v * h;
    t += h;

    // Floor and ceiling bounds
    if (y < DRONE_MIN_Y) {
      y = DRONE_MIN_Y;
      if (v < 0) v = 0;
    } else if (y > DRONE_MAX_Y) {
      y = DRONE_MAX_Y;
      if (v > 0) v = 0;
    }

    // Optional physical pin below setpoint (used in WindupTrap)
    pinned = params.pinDuration > 0 && t <= params.pinDuration;
    if (pinned && y > params.pinCeilingY) {
      y = params.pinCeilingY;
      if (v > 0) v = 0;
    }

    if (y > maxY) {
      maxY = y;
    }

    if (Math.abs(params.targetY - y) <= 0.12) {
      withinBandSeconds += h;
      if (settledAt === null && withinBandSeconds >= 0.4) {
        settledAt = Math.max(0, t - 0.4);
      }
    } else {
      withinBandSeconds = 0;
      settledAt = null;
    }

    lastMeasuredY = measuredY;
    lastError = error;
  }

  const lastSample = state.history[state.history.length - 1];
  let history = state.history;
  if (!lastSample || t - lastSample.t >= 0.03) {
    history = [...state.history, { t, y, thrust, integralTerm: iTerm }];
    if (history.length > MAX_HISTORY_POINTS) {
      history = history.slice(history.length - MAX_HISTORY_POINTS);
    }
  }

  return {
    y,
    v,
    t,
    integral,
    sensorBuffer: buffer,
    lastMeasuredY,
    lastError,
    thrust,
    pTerm,
    iTerm,
    dTerm,
    saturated,
    pinned,
    maxY,
    settledAt,
    withinBandSeconds,
    history,
  };
}

export function simulatePidDrone(
  overrides: Partial<PidDroneParams>,
  seconds = 6.0,
  dt = 1 / 60
): PidDroneState {
  const params = { ...DEFAULT_PID_DRONE_PARAMS, ...overrides };
  let state = createInitialPidDroneState(params);
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i += 1) {
    state = stepPidDrone(state, params, dt);
  }
  return state;
}
