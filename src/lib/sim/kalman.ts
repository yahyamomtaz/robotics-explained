export interface GaussianBelief {
  mean: number;
  variance: number;
}

export interface KalmanUpdateResult {
  belief: GaussianBelief;
  kalmanGain: number;
  innovation: number;
}

export function gaussianPdf(x: number, mean: number, variance: number): number {
  const safeVar = Math.max(1e-6, variance);
  const coeff = 1 / Math.sqrt(2 * Math.PI * safeVar);
  const exponent = -((x - mean) ** 2) / (2 * safeVar);
  return coeff * Math.exp(exponent);
}

/**
 * 1D Kalman Predict step:
 * Advances mean by commanded displacement dx and adds motion process variance Q.
 */
export function kalmanPredict(
  prior: GaussianBelief,
  dx: number,
  processVariance: number
): GaussianBelief {
  return {
    mean: prior.mean + dx,
    variance: prior.variance + Math.max(0, processVariance),
  };
}

/**
 * 1D Kalman Update step:
 * Fuses predicted belief N(mu, P) with noisy position measurement z ~ N(x, R).
 * Posterior variance P_post = (1 - K) P is strictly smaller than min(P, R).
 */
export function kalmanUpdate(
  predicted: GaussianBelief,
  measurement: number,
  measurementVariance: number
): KalmanUpdateResult {
  const r = Math.max(1e-6, measurementVariance);
  const p = Math.max(1e-6, predicted.variance);
  const kalmanGain = p / (p + r);
  const innovation = measurement - predicted.mean;
  const mean = predicted.mean + kalmanGain * innovation;
  const variance = (1 - kalmanGain) * p;

  return {
    belief: { mean, variance },
    kalmanGain,
    innovation,
  };
}
