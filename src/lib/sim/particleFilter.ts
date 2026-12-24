import { createRng, sampleGaussian } from "./sensors";

export interface Particle {
  x: number;
  weight: number;
}

export const HALLWAY_LENGTH = 20.0;
/**
 * Three visually identical doors at asymmetric spacing:
 * gap(door0, door1) = 5.0 m, gap(door1, door2) = 7.0 m.
 * Standing in front of one door produces 3 equal hypotheses; moving +5 m right
 * breaks the symmetry and collapses belief onto the true location.
 */
export const HALLWAY_DOORS = [4.0, 9.0, 16.0] as const;
export const DOOR_HALF_WIDTH = 0.75;

export function isAtDoor(x: number): boolean {
  return HALLWAY_DOORS.some((d) => Math.abs(x - d) <= DOOR_HALF_WIDTH);
}

export function createUniformParticles(
  count: number,
  seed = 7
): Particle[] {
  const rng = createRng(seed);
  const w = 1 / count;
  const particles: Particle[] = [];
  for (let i = 0; i < count; i += 1) {
    particles.push({
      x: rng() * HALLWAY_LENGTH,
      weight: w,
    });
  }
  return particles;
}

export function predictParticles(
  particles: readonly Particle[],
  dx: number,
  motionNoiseStd: number,
  seed: number
): Particle[] {
  const rng = createRng(seed);
  return particles.map((p) => {
    const moved = p.x + dx + sampleGaussian(rng, motionNoiseStd);
    const clamped = Math.max(0.1, Math.min(HALLWAY_LENGTH - 0.1, moved));
    return { x: clamped, weight: p.weight };
  });
}

/**
 * Updates particle weights given a binary door-detector observation (seesDoor)
 * and applies low-variance systematic resampling with small random re-injection
 * to prevent particle deprivation.
 */
export function updateAndResampleParticles(
  particles: readonly Particle[],
  seesDoor: boolean,
  seed: number,
  sensorAccuracy = 0.94,
  randomInjectionRate = 0.025
): Particle[] {
  const n = particles.length;
  if (n === 0) return [];
  const rng = createRng(seed);

  // 1. Likelihood weighting
  let sumW = 0;
  const weighted = particles.map((p) => {
    const particleAtDoor = isAtDoor(p.x);
    const likelihood =
      particleAtDoor === seesDoor ? sensorAccuracy : 1 - sensorAccuracy;
    const w = p.weight * likelihood;
    sumW += w;
    return { x: p.x, weight: w };
  });

  if (sumW <= 1e-12) {
    return createUniformParticles(n, seed + 13);
  }

  for (const p of weighted) {
    p.weight /= sumW;
  }

  // 2. Low-variance systematic resampling
  const resampled: Particle[] = [];
  const step = 1 / n;
  const r0 = rng() * step;
  let cdf = weighted[0].weight;
  let idx = 0;

  for (let i = 0; i < n; i += 1) {
    if (rng() < randomInjectionRate) {
      resampled.push({
        x: rng() * HALLWAY_LENGTH,
        weight: 1 / n,
      });
      continue;
    }

    const u = r0 + i * step;
    while (u > cdf && idx < n - 1) {
      idx += 1;
      cdf += weighted[idx].weight;
    }
    // Small roughening jitter keeps clusters from collapsing to a single exact float.
    const jittered = Math.max(
      0.1,
      Math.min(HALLWAY_LENGTH - 0.1, weighted[idx].x + sampleGaussian(rng, 0.08))
    );
    resampled.push({ x: jittered, weight: 1 / n });
  }

  return resampled;
}

export function particleStats(particles: readonly Particle[]): {
  mean: number;
  stdDev: number;
  fractionNear: (x: number, radius?: number) => number;
} {
  const n = particles.length;
  if (n === 0) {
    return { mean: 0, stdDev: 0, fractionNear: () => 0 };
  }
  const mean = particles.reduce((acc, p) => acc + p.x, 0) / n;
  const variance =
    particles.reduce((acc, p) => acc + (p.x - mean) ** 2, 0) / n;

  return {
    mean,
    stdDev: Math.sqrt(variance),
    fractionNear: (x: number, radius = 1.2) =>
      particles.filter((p) => Math.abs(p.x - x) <= radius).length / n,
  };
}
