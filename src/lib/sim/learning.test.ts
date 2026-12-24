import { describe, expect, it } from "vitest";
import {
  DEFAULT_CART_POLE_PARAMS,
  REAL_HARDWARE_SHIFT,
  evaluateRewardShaping,
  simulateCartPole,
} from "./learning";

describe("RL sim-to-real and reward hacking simulations", () => {
  it("both policies balance in nominal zero-delay simulation", () => {
    const nom = simulateCartPole({
      ...DEFAULT_CART_POLE_PARAMS,
      policy: "nominal",
    });
    const rand = simulateCartPole({
      ...DEFAULT_CART_POLE_PARAMS,
      policy: "randomized",
    });

    expect(nom.fallen).toBe(false);
    expect(rand.fallen).toBe(false);
  });

  it("nominal policy falls under real-hardware shift while domain-randomized policy survives", () => {
    const nomReal = simulateCartPole({
      ...REAL_HARDWARE_SHIFT,
      policy: "nominal",
    });
    const randReal = simulateCartPole({
      ...REAL_HARDWARE_SHIFT,
      policy: "randomized",
    });

    expect(nomReal.fallen).toBe(true);
    expect(randReal.fallen).toBe(false);
  });

  it("exposes reward hacks under skewed weights and picks balanced walker when weights are balanced", () => {
    const statueWin = evaluateRewardShaping({
      forwardWeight: 0.2,
      uprightWeight: 1.5,
      energyPenalty: 2.0,
      aliveBonus: 3.0,
    });
    expect(statueWin.winner.profile.id).toBe("statue");

    const flailWin = evaluateRewardShaping({
      forwardWeight: 3.0,
      uprightWeight: 1.5,
      energyPenalty: 0.0,
      aliveBonus: 1.0,
    });
    expect(flailWin.winner.profile.id).toBe("flailer");

    const balancedWin = evaluateRewardShaping({
      forwardWeight: 2.0,
      uprightWeight: 2.0,
      energyPenalty: 0.8,
      aliveBonus: 1.0,
    });
    expect(balancedWin.winner.profile.id).toBe("balanced");
  });
});
