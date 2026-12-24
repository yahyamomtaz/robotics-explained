import { wrapAngle } from "./rover";

/** Deterministic mulberry32 PRNG for repeatable browser & test simulations. */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sampleGaussian(rng: () => number, stdDev: number): number {
  if (stdDev <= 0) return 0;
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return z * stdDev;
}

/**
 * Exact double-integration drift of a stationary accelerometer with constant bias b:
 * x_drift(t) = 0.5 * b * t^2.
 */
export function accelerometerBiasDrift(biasMps2: number, seconds: number): number {
  return 0.5 * biasMps2 * seconds * seconds;
}

export interface SquareOdomParams {
  /** Constant IMU gyro bias in degrees per second. */
  gyroBiasDegPerSec: number;
  /** Wheel scale error fraction (e.g. 0.03 = wheels read 3% fast). */
  wheelScaleError: number;
  /** Random wheel-slip noise standard deviation (m/s). */
  slipNoiseStd: number;
  /** Random seed for deterministic replay. */
  seed: number;
}

export interface PathPoint {
  x: number;
  y: number;
  theta: number;
}

export interface SquareOdomResult {
  truePath: PathPoint[];
  odomPath: PathPoint[];
  finalErrorM: number;
  maxErrorM: number;
}

export const DEFAULT_SQUARE_ODOM_PARAMS: SquareOdomParams = {
  gyroBiasDegPerSec: 1.8,
  wheelScaleError: 0.03,
  slipNoiseStd: 0.04,
  seed: 42,
};

/**
 * Simulates a rover driving a 4m x 4m closed square loop (ending back at (0, 0)),
 * comparing true motion against dead-reckoning odometry corrupted by gyro bias and slip.
 */
export function simulateSquareOdometry(
  params: SquareOdomParams = DEFAULT_SQUARE_ODOM_PARAMS
): SquareOdomResult {
  const rng = createRng(params.seed);
  const dt = 0.05;
  const sideLen = 4.0;
  const speed = 1.0; // 4 s per side
  const turnRate = Math.PI / 2; // 1 s per 90-deg turn
  const gyroBiasRad = (params.gyroBiasDegPerSec * Math.PI) / 180;

  let tx = 0;
  let ty = 0;
  let tTheta = 0;

  let ox = 0;
  let oy = 0;
  let oTheta = 0;

  const truePath: PathPoint[] = [{ x: 0, y: 0, theta: 0 }];
  const odomPath: PathPoint[] = [{ x: 0, y: 0, theta: 0 }];
  let maxErrorM = 0;

  const advance = (vCmd: number, wCmd: number, duration: number) => {
    const steps = Math.round(duration / dt);
    for (let i = 0; i < steps; i += 1) {
      // Ground-truth kinematics
      tx += vCmd * Math.cos(tTheta + 0.5 * wCmd * dt) * dt;
      ty += vCmd * Math.sin(tTheta + 0.5 * wCmd * dt) * dt;
      tTheta = wrapAngle(tTheta + wCmd * dt);

      // Corrupted dead-reckoning measurements
      const vMeas =
        vCmd * (1 + params.wheelScaleError) +
        (vCmd > 0 ? sampleGaussian(rng, params.slipNoiseStd) : 0);
      const wMeas = wCmd + gyroBiasRad + sampleGaussian(rng, 0.015);

      ox += vMeas * Math.cos(oTheta + 0.5 * wMeas * dt) * dt;
      oy += vMeas * Math.sin(oTheta + 0.5 * wMeas * dt) * dt;
      oTheta = wrapAngle(oTheta + wMeas * dt);

      const err = Math.hypot(ox - tx, oy - ty);
      if (err > maxErrorM) maxErrorM = err;

      if (i % 2 === 0 || i === steps - 1) {
        truePath.push({ x: tx, y: ty, theta: tTheta });
        odomPath.push({ x: ox, y: oy, theta: oTheta });
      }
    }
  };

  for (let side = 0; side < 4; side += 1) {
    advance(speed, 0, sideLen / speed);
    advance(0, turnRate, 1.0);
  }

  const finalErrorM = Math.hypot(ox - tx, oy - ty);
  return { truePath, odomPath, finalErrorM, maxErrorM };
}

export interface NoiseVsBiasParams {
  /** Standard deviation of zero-mean beacon noise (meters). */
  beaconNoiseStd: number;
  /** Moving-average window size (samples, 1 to 25). */
  movingAvgWindow: number;
  /** Constant velocity bias in the smooth encoder (m/s). */
  encoderBias: number;
  seed: number;
}

export interface SensorSeriesPoint {
  t: number;
  truth: number;
  beaconRaw: number;
  beaconSmoothed: number;
  encoderIntegrated: number;
}

export interface NoiseVsBiasResult {
  series: SensorSeriesPoint[];
  rawBeaconRmse: number;
  smoothedBeaconRmse: number;
  encoderFinalDrift: number;
}

export const DEFAULT_NOISE_VS_BIAS_PARAMS: NoiseVsBiasParams = {
  beaconNoiseStd: 0.45,
  movingAvgWindow: 9,
  encoderBias: 0.14,
  seed: 101,
};

/**
 * Compares a noisy-but-unbiased position beacon, a moving-average filter of that beacon
 * (showing lag on sudden changes), and a smooth-but-biased integrated velocity encoder.
 */
export function simulateNoiseVsBias(
  params: NoiseVsBiasParams = DEFAULT_NOISE_VS_BIAS_PARAMS
): NoiseVsBiasResult {
  const rng = createRng(params.seed);
  const dt = 0.1;
  const totalT = 12.0;
  const steps = Math.round(totalT / dt);
  const win = Math.max(1, Math.round(params.movingAvgWindow));

  const rawHistory: number[] = [];
  const series: SensorSeriesPoint[] = [];

  let encoderPos = 0;
  let prevTruth = 0;
  let rawSqErr = 0;
  let smoothSqErr = 0;

  for (let i = 0; i <= steps; i += 1) {
    const t = i * dt;
    // Piecewise trajectory with a sharp maneuver between t = 3..7 s.
    let truth = 0;
    if (t < 2.5) {
      truth = 0.4 * t;
    } else if (t < 5.5) {
      truth = 1.0 + 1.8 * (t - 2.5);
    } else if (t < 8.5) {
      truth = 6.4 - 1.4 * (t - 5.5);
    } else {
      truth = 2.2 + 0.5 * (t - 8.5);
    }

    const trueVel = i === 0 ? 0 : (truth - prevTruth) / dt;
    if (i > 0) {
      const measVel = trueVel + params.encoderBias + sampleGaussian(rng, 0.02);
      encoderPos += measVel * dt;
    }

    const beaconRaw = truth + sampleGaussian(rng, params.beaconNoiseStd);
    rawHistory.push(beaconRaw);
    const slice = rawHistory.slice(Math.max(0, rawHistory.length - win));
    const beaconSmoothed =
      slice.reduce((acc, v) => acc + v, 0) / slice.length;

    rawSqErr += (beaconRaw - truth) ** 2;
    smoothSqErr += (beaconSmoothed - truth) ** 2;

    series.push({
      t,
      truth,
      beaconRaw,
      beaconSmoothed,
      encoderIntegrated: encoderPos,
    });
    prevTruth = truth;
  }

  const last = series[series.length - 1];
  return {
    series,
    rawBeaconRmse: Math.sqrt(rawSqErr / series.length),
    smoothedBeaconRmse: Math.sqrt(smoothSqErr / series.length),
    encoderFinalDrift: Math.abs(last.encoderIntegrated - last.truth),
  };
}
