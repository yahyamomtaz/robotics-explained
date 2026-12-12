/**
 * 3x3 homogeneous transformation matrix in SE(2), stored row-major:
 * [ r00, r01, tx,
 *   r10, r11, ty,
 *     0,   0,  1 ]
 */
export type Mat3 = [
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

export interface Vec2 {
  x: number;
  y: number;
}

export interface Pose2D {
  x: number;
  y: number;
  /** Heading in radians. */
  theta: number;
}

export type TransformStep =
  | { id: string; kind: "translate"; dx: number; dy: number }
  | { id: string; kind: "rotate"; deg: number };

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function identityMat3(): Mat3 {
  return [1, 0, 0, 0, 1, 0, 0, 0, 1];
}

export function translationMat3(tx: number, ty: number): Mat3 {
  return [1, 0, tx, 0, 1, ty, 0, 0, 1];
}

export function rotationMat3(thetaRad: number): Mat3 {
  const c = Math.cos(thetaRad);
  const s = Math.sin(thetaRad);
  return [c, -s, 0, s, c, 0, 0, 0, 1];
}

export function poseToMat3(pose: Pose2D): Mat3 {
  const c = Math.cos(pose.theta);
  const s = Math.sin(pose.theta);
  return [c, -s, pose.x, s, c, pose.y, 0, 0, 1];
}

export function mat3ToPose(m: Mat3): Pose2D {
  return {
    x: m[2],
    y: m[5],
    theta: Math.atan2(m[3], m[0]),
  };
}

export function multiplyMat3(a: Mat3, b: Mat3): Mat3 {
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

/**
 * Exact inverse of a rigid-body SE(2) transform:
 * T^-1 = [ R^T  -R^T t ]
 *        [  0      1   ]
 */
export function invertRigidMat3(m: Mat3): Mat3 {
  const r00 = m[0];
  const r01 = m[1];
  const tx = m[2];
  const r10 = m[3];
  const r11 = m[4];
  const ty = m[5];

  return [
    r00,
    r10,
    -(r00 * tx + r10 * ty),
    r01,
    r11,
    -(r01 * tx + r11 * ty),
    0,
    0,
    1,
  ];
}

export function transformPoint(m: Mat3, p: Vec2): Vec2 {
  return {
    x: m[0] * p.x + m[1] * p.y + m[2],
    y: m[3] * p.x + m[4] * p.y + m[5],
  };
}

export function stepToMat3(step: TransformStep): Mat3 {
  if (step.kind === "translate") {
    return translationMat3(step.dx, step.dy);
  }
  return rotationMat3(degToRad(step.deg));
}

/**
 * Composes a sequence of body-frame (intrinsic) transforms in order:
 * T_total = T_1 * T_2 * ... * T_k.
 * Returns each intermediate pose along with the final composed matrix.
 */
export function composeTransformChain(steps: TransformStep[]): {
  matrices: Mat3[];
  poses: Pose2D[];
  finalMatrix: Mat3;
  finalPose: Pose2D;
} {
  let current = identityMat3();
  const matrices: Mat3[] = [current];
  const poses: Pose2D[] = [mat3ToPose(current)];

  for (const step of steps) {
    current = multiplyMat3(current, stepToMat3(step));
    matrices.push(current);
    poses.push(mat3ToPose(current));
  }

  return {
    matrices,
    poses,
    finalMatrix: current,
    finalPose: poses[poses.length - 1],
  };
}

/**
 * Maps a point detected in the sensor frame through base frame into world frame:
 * p_world = T_world_base * T_base_sensor * p_sensor.
 */
export function mapSensorPointToWorld(
  baseInWorld: Pose2D,
  sensorInBase: Pose2D,
  pointInSensor: Vec2
): {
  tWorldBase: Mat3;
  tBaseSensor: Mat3;
  tWorldSensor: Mat3;
  pointInBase: Vec2;
  pointInWorld: Vec2;
} {
  const tWorldBase = poseToMat3(baseInWorld);
  const tBaseSensor = poseToMat3(sensorInBase);
  const tWorldSensor = multiplyMat3(tWorldBase, tBaseSensor);
  const pointInBase = transformPoint(tBaseSensor, pointInSensor);
  const pointInWorld = transformPoint(tWorldSensor, pointInSensor);

  return {
    tWorldBase,
    tBaseSensor,
    tWorldSensor,
    pointInBase,
    pointInWorld,
  };
}
