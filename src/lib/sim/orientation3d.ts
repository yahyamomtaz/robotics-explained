export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type Mat3x3 = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function rotX(rad: number): Mat3x3 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [1, 0, 0, 0, c, -s, 0, s, c];
}

export function rotY(rad: number): Mat3x3 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
}

export function rotZ(rad: number): Mat3x3 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [c, -s, 0, s, c, 0, 0, 0, 1];
}

export function mulMat3x3(a: Mat3x3, b: Mat3x3): Mat3x3 {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],

    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],

    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

export function applyMat3x3(m: Mat3x3, v: Vec3): Vec3 {
  return {
    x: m[0] * v.x + m[1] * v.y + m[2] * v.z,
    y: m[3] * v.x + m[4] * v.y + m[5] * v.z,
    z: m[6] * v.x + m[7] * v.y + m[8] * v.z,
  };
}

export function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

/**
 * Intrinsic Z-Y-X (yaw -> pitch -> roll) Euler rotation matrix:
 * R = Rz(yaw) * Ry(pitch) * Rx(roll).
 *
 * Also returns the physical rotation axis of each gimbal ring in world space:
 * - outer yaw ring rotates around world Z = (0, 0, 1)
 * - middle pitch ring rotates around Rz(yaw) * (0, 1, 0)
 * - inner roll ring rotates around Rz(yaw) * Ry(pitch) * (1, 0, 0)
 *
 * When pitch = +-90 deg, the inner roll axis aligns with +-world Z (the outer yaw axis),
 * collapsing the 3 rotation axes into 2 (gimbal lock).
 */
export function computeEulerGimbal(
  yawDeg: number,
  pitchDeg: number,
  rollDeg: number
): {
  rYaw: Mat3x3;
  rYawPitch: Mat3x3;
  rTotal: Mat3x3;
  yawAxis: Vec3;
  pitchAxis: Vec3;
  rollAxis: Vec3;
  /** |dot(yawAxis, rollAxis)| in [0, 1]: 0 = orthogonal, 1 = full gimbal lock. */
  lockAlignment: number;
} {
  const rYaw = rotZ(degToRad(yawDeg));
  const rPitch = rotY(degToRad(pitchDeg));
  const rRoll = rotX(degToRad(rollDeg));

  const rYawPitch = mulMat3x3(rYaw, rPitch);
  const rTotal = mulMat3x3(rYawPitch, rRoll);

  const yawAxis: Vec3 = { x: 0, y: 0, z: 1 };
  const pitchAxis = applyMat3x3(rYaw, { x: 0, y: 1, z: 0 });
  const rollAxis = applyMat3x3(rYawPitch, { x: 1, y: 0, z: 0 });
  const lockAlignment = Math.abs(dot3(yawAxis, rollAxis));

  return {
    rYaw,
    rYawPitch,
    rTotal,
    yawAxis,
    pitchAxis,
    rollAxis,
    lockAlignment,
  };
}

/**
 * Lightweight isometric-style perspective projection from 3D robotics coordinates
 * (X forward-right, Y left, Z up) into 2D SVG canvas coordinates.
 */
export function project3DTo2D(
  p: Vec3,
  cx: number,
  cy: number,
  scale: number
): { x: number; y: number; depth: number } {
  // Camera tilted down 24 deg, rotated 34 deg around Z for clear 3-axis readability.
  const az = degToRad(34);
  const el = degToRad(22);

  const x1 = -p.x * Math.sin(az) + p.y * Math.cos(az);
  const y1 = -p.x * Math.cos(az) - p.y * Math.sin(az);
  const z1 = p.z;

  const screenX = x1;
  const screenY = z1 * Math.cos(el) - y1 * Math.sin(el);
  const depth = y1 * Math.cos(el) + z1 * Math.sin(el);

  const persp = 4.6 / (4.6 - depth * 0.35);

  return {
    x: cx + screenX * scale * persp,
    y: cy - screenY * scale * persp,
    depth,
  };
}
