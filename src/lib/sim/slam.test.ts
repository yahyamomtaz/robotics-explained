import { describe, expect, it } from "vitest";
import {
  buildLoopClosureScenario,
  castLidarScan,
  createEmptyLogOddsGrid,
  logOddsToProb,
  updateOccupancyGrid,
} from "./slam";

describe("Mapping and SLAM simulation", () => {
  it("marks traversed cells free and wall-hit cells occupied in log-odds occupancy grid", () => {
    const pose = { x: 1.6, y: 1.6, theta: 0 };
    const rays = castLidarScan(pose);
    let grid = createEmptyLogOddsGrid();
    for (let i = 0; i < 4; i += 1) {
      grid = updateOccupancyGrid(grid, pose, rays);
    }

    const probs = Array.from(grid, logOddsToProb);
    const freeCount = probs.filter((p) => p < 0.35).length;
    const occCount = probs.filter((p) => p > 0.65).length;

    expect(freeCount).toBeGreaterThan(25);
    expect(occCount).toBeGreaterThan(10);
  });

  it("closes a drifting corridor loop via pose-graph relaxation", () => {
    const scenario = buildLoopClosureScenario(1.0);

    expect(scenario.odomLoopGapM).toBeGreaterThan(0.6);
    expect(scenario.optimizedLoopGapM).toBeLessThan(0.02);
  });
});
