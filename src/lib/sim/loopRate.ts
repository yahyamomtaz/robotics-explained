import { wrapAngle } from "./rover";

export interface LoopRateParams {
  /** Software control loop frequency in Hz (2 to 100). */
  controlHz: number;
  /** Constant forward speed in m/s. */
  speed: number;
}

export interface TrackPoint {
  x: number;
  y: number;
}

export interface LoopRateState {
  x: number;
  y: number;
  theta: number;
  t: number;
  /** Held steering rate command in rad/s. */
  omegaCmd: number;
  timeToNextControl: number;
  ticksExecuted: number;
  maxAbsError: number;
  crashed: boolean;
  finished: boolean;
  trail: TrackPoint[];
  samplePoints: TrackPoint[];
}

export const TRACK_LENGTH = 12.0;
export const CORRIDOR_HALF_WIDTH = 0.85;
const TRACK_AMPLITUDE = 1.15;
const TRACK_WAVELENGTH = 8.0;
const PHYSICS_SUBSTEP = 0.002;
const MAX_OMEGA = 5.5;

export const DEFAULT_LOOP_RATE_PARAMS: LoopRateParams = {
  controlHz: 50,
  speed: 2.6,
};

export function trackY(x: number): number {
  return TRACK_AMPLITUDE * Math.sin((2 * Math.PI * x) / TRACK_WAVELENGTH);
}

export function trackHeading(x: number): number {
  const slope =
    TRACK_AMPLITUDE *
    ((2 * Math.PI) / TRACK_WAVELENGTH) *
    Math.cos((2 * Math.PI * x) / TRACK_WAVELENGTH);
  return Math.atan(slope);
}

export function computeSteeringCommand(
  x: number,
  y: number,
  theta: number
): number {
  const yError = trackY(x) - y;
  const headingError = wrapAngle(trackHeading(x) - theta);
  const rawOmega = 5.5 * yError + 4.5 * headingError;
  return Math.max(-MAX_OMEGA, Math.min(MAX_OMEGA, rawOmega));
}

export function createInitialLoopRateState(): LoopRateState {
  const startHeading = trackHeading(0);
  return {
    x: 0,
    y: 0.28, // Slight initial lateral offset so feedback acts immediately.
    theta: startHeading,
    t: 0,
    omegaCmd: computeSteeringCommand(0, 0.28, startHeading),
    timeToNextControl: 0,
    ticksExecuted: 0,
    maxAbsError: 0.28,
    crashed: false,
    finished: false,
    trail: [{ x: 0, y: 0.28 }],
    samplePoints: [{ x: 0, y: 0.28 }],
  };
}

export function stepLoopRate(
  state: LoopRateState,
  params: LoopRateParams,
  dt: number
): LoopRateState {
  if (state.crashed || state.finished || dt <= 0) return state;

  const controlPeriod = 1 / Math.max(1, params.controlHz);
  let x = state.x;
  let y = state.y;
  let theta = state.theta;
  let t = state.t;
  let omegaCmd = state.omegaCmd;
  let timeToNextControl = state.timeToNextControl;
  let ticksExecuted = state.ticksExecuted;
  let maxAbsError = state.maxAbsError;
  let crashed = false;
  let finished = false;
  const newSamples: TrackPoint[] = [];

  const substeps = Math.max(1, Math.ceil(dt / PHYSICS_SUBSTEP));
  const h = dt / substeps;

  for (let i = 0; i < substeps; i += 1) {
    timeToNextControl -= h;
    if (timeToNextControl <= 1e-9) {
      omegaCmd = computeSteeringCommand(x, y, theta);
      ticksExecuted += 1;
      newSamples.push({ x, y });
      timeToNextControl += controlPeriod;
    }

    const midTheta = theta + 0.5 * omegaCmd * h;
    x += params.speed * Math.cos(midTheta) * h;
    y += params.speed * Math.sin(midTheta) * h;
    theta = wrapAngle(theta + omegaCmd * h);
    t += h;

    const absError = Math.abs(y - trackY(x));
    if (absError > maxAbsError) {
      maxAbsError = absError;
    }

    if (absError > CORRIDOR_HALF_WIDTH) {
      crashed = true;
      break;
    }
    if (x >= TRACK_LENGTH) {
      finished = true;
      break;
    }
  }

  const last = state.trail[state.trail.length - 1];
  const shouldAppendTrail =
    !last || Math.hypot(x - last.x, y - last.y) >= 0.08 || crashed || finished;

  return {
    x,
    y,
    theta,
    t,
    omegaCmd,
    timeToNextControl,
    ticksExecuted,
    maxAbsError,
    crashed,
    finished,
    trail: shouldAppendTrail ? [...state.trail, { x, y }] : state.trail,
    samplePoints:
      newSamples.length > 0
        ? [...state.samplePoints, ...newSamples]
        : state.samplePoints,
  };
}

export function simulateLoopRate(
  params: LoopRateParams,
  maxTime = 12,
  dt = 1 / 60
): LoopRateState {
  let state = createInitialLoopRateState();
  const maxSteps = Math.ceil(maxTime / dt);
  for (let i = 0; i < maxSteps && !state.crashed && !state.finished; i += 1) {
    state = stepLoopRate(state, params, dt);
  }
  return state;
}
