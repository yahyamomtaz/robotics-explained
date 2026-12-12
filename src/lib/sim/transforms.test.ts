import { describe, expect, it } from "vitest";
import {
  composeTransformChain,
  degToRad,
  identityMat3,
  invertRigidMat3,
  mapSensorPointToWorld,
  multiplyMat3,
  poseToMat3,
  transformPoint,
} from "./transforms";

describe("SE(2) transforms simulation", () => {
  it("demonstrates non-commutativity of translation and rotation", () => {
    const translateThenRotate = composeTransformChain([
      { id: "t", kind: "translate", dx: 2, dy: 0 },
      { id: "r", kind: "rotate", deg: 90 },
    ]);

    const rotateThenTranslate = composeTransformChain([
      { id: "r", kind: "rotate", deg: 90 },
      { id: "t", kind: "translate", dx: 2, dy: 0 },
    ]);

    // Translate(2, 0) then Rotate(90): rover sits at (2, 0) facing +Y
    expect(translateThenRotate.finalPose.x).toBeCloseTo(2, 5);
    expect(translateThenRotate.finalPose.y).toBeCloseTo(0, 5);
    expect(translateThenRotate.finalPose.theta).toBeCloseTo(Math.PI / 2, 5);

    // Rotate(90) then Translate(2, 0) in body frame: rover sits at (0, 2) facing +Y
    expect(rotateThenTranslate.finalPose.x).toBeCloseTo(0, 5);
    expect(rotateThenTranslate.finalPose.y).toBeCloseTo(2, 5);
    expect(rotateThenTranslate.finalPose.theta).toBeCloseTo(Math.PI / 2, 5);
  });

  it("computes an exact inverse for rigid SE(2) matrices", () => {
    const t = poseToMat3({ x: 3.4, y: -1.7, theta: degToRad(37) });
    const inv = invertRigidMat3(t);
    const prod = multiplyMat3(t, inv);
    const id = identityMat3();

    for (let i = 0; i < 9; i += 1) {
      expect(prod[i]).toBeCloseTo(id[i], 6);
    }

    const pt = { x: 1.5, y: -2.2 };
    const roundTrip = transformPoint(inv, transformPoint(t, pt));
    expect(roundTrip.x).toBeCloseTo(pt.x, 6);
    expect(roundTrip.y).toBeCloseTo(pt.y, 6);
  });

  it("chains world -> base -> sensor coordinates accurately", () => {
    // Rover at (2, 1) facing +Y (90 deg). Sensor mounted 0.5 m forward on base, angled 0 deg.
    // Obstacle 1.0 m straight ahead of sensor -> 1.5 m ahead of base -> world (2, 2.5).
    const res = mapSensorPointToWorld(
      { x: 2, y: 1, theta: degToRad(90) },
      { x: 0.5, y: 0, theta: 0 },
      { x: 1.0, y: 0 }
    );

    expect(res.pointInBase.x).toBeCloseTo(1.5, 5);
    expect(res.pointInBase.y).toBeCloseTo(0, 5);
    expect(res.pointInWorld.x).toBeCloseTo(2, 5);
    expect(res.pointInWorld.y).toBeCloseTo(2.5, 5);
  });
});
