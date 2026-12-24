"use client";

import { useMemo, useState } from "react";
import {
  DEFAULT_REWARD_WEIGHTS,
  type RewardWeights,
  type WalkerBehaviorId,
  evaluateRewardShaping,
} from "@/lib/sim/learning";
import { useSimulationLoop } from "@/lib/hooks/useSimulationLoop";
import {
  SliderControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 540;
const SVG_H = 155;

function StickWalkerScene({
  behavior,
  phase,
}: {
  behavior: WalkerBehaviorId;
  phase: number;
}) {
  const groundY = 128;
  // Compute pose geometry for each emergent behavior
  let torsoX = 110;
  let torsoY = 74;
  let leanRad = 0;
  let stride = 0;
  let bounce = 0;

  if (behavior === "faceplant") {
    const p = (phase % 2.2) / 2.2;
    const fallT = Math.min(1, p * 1.45);
    torsoX = 110 + fallT * 175;
    leanRad = fallT * 1.45;
    torsoY = 74 + fallT * fallT * 42;
    stride = 0.7;
  } else if (behavior === "statue") {
    torsoX = 240;
    torsoY = 74;
    leanRad = 0;
    stride = 0.08;
  } else if (behavior === "flailer") {
    torsoX = 80 + ((phase * 110) % 380);
    bounce = Math.abs(Math.sin(phase * 12)) * 24;
    torsoY = 72 - bounce;
    leanRad = Math.sin(phase * 12) * 0.35;
    stride = Math.sin(phase * 16) * 1.15;
  } else {
    torsoX = 80 + ((phase * 78) % 380);
    bounce = Math.abs(Math.sin(phase * 5)) * 4;
    torsoY = 74 - bounce;
    leanRad = 0.08;
    stride = Math.sin(phase * 5) * 0.55;
  }

  const headX = torsoX + Math.sin(leanRad) * 28;
  const headY = torsoY - Math.cos(leanRad) * 28;
  const foot1X = torsoX + Math.sin(stride) * 26;
  const foot1Y = Math.min(groundY, torsoY + Math.cos(stride) * 52);
  const foot2X = torsoX + Math.sin(-stride) * 26;
  const foot2Y = Math.min(groundY, torsoY + Math.cos(-stride) * 52);

  const color = behavior === "balanced" ? "#34d399" : "#fbbf24";

  return (
    <svg
      viewBox={`0 0 ${SVG_W} ${SVG_H}`}
      className="block h-auto w-full"
      role="img"
      aria-label={`Animated 2D walker exhibiting ${behavior} behavior`}
    >
      {/* Floor */}
      <line
        x1={16}
        y1={groundY}
        x2={SVG_W - 16}
        y2={groundY}
        stroke="#334155"
        strokeWidth={2}
      />
      {[60, 140, 220, 300, 380, 460].map((gx) => (
        <line
          key={gx}
          x1={gx}
          y1={groundY}
          x2={gx - 8}
          y2={groundY + 8}
          stroke="#1e293b"
          strokeWidth={1.5}
        />
      ))}

      {/* Legs */}
      <line
        x1={torsoX}
        y1={torsoY}
        x2={foot2X}
        y2={foot2Y}
        stroke="#64748b"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <line
        x1={torsoX}
        y1={torsoY}
        x2={foot1X}
        y2={foot1Y}
        stroke={color}
        strokeWidth={4.5}
        strokeLinecap="round"
      />

      {/* Torso + head */}
      <line
        x1={torsoX}
        y1={torsoY}
        x2={headX}
        y2={headY}
        stroke="#e6ebf5"
        strokeWidth={5.5}
        strokeLinecap="round"
      />
      <circle
        cx={headX}
        cy={headY - 4}
        r={8}
        fill={color}
        stroke="#0f141f"
        strokeWidth={1.5}
      />
      <circle cx={torsoX} cy={torsoY} r={4} fill="#0f141f" stroke="#e6ebf5" strokeWidth={1.5} />

      <text x={18} y={20} fontSize={10.5} fontWeight={600} fill={color}>
        Emergent RL Policy:{" "}
        {behavior === "balanced" ? "Balanced Walker" : `${behavior.toUpperCase()} (Reward Hack!)`}
      </text>
    </svg>
  );
}

const PRESETS: Array<{ label: string; weights: RewardWeights }> = [
  {
    label: "Speed only",
    weights: {
      forwardWeight: 3.5,
      uprightWeight: 0.2,
      energyPenalty: 0.05,
      aliveBonus: 0.1,
    },
  },
  {
    label: "High survival",
    weights: {
      forwardWeight: 0.2,
      uprightWeight: 1.5,
      energyPenalty: 1.5,
      aliveBonus: 3.0,
    },
  },
  {
    label: "Free torque",
    weights: {
      forwardWeight: 3.0,
      uprightWeight: 1.5,
      energyPenalty: 0.0,
      aliveBonus: 1.0,
    },
  },
  {
    label: "Balanced",
    weights: {
      forwardWeight: 2.0,
      uprightWeight: 2.0,
      energyPenalty: 0.8,
      aliveBonus: 1.0,
    },
  },
];

export default function RewardHackingDemo() {
  const [weights, setWeights] = useState<RewardWeights>(DEFAULT_REWARD_WEIGHTS);
  const [phase, setPhase] = useState(0);

  useSimulationLoop({
    running: true,
    fixedDt: 1 / 60,
    onStep: (dt) => setPhase((p) => p + dt),
  });

  const { scored, winner } = useMemo(
    () => evaluateRewardShaping(weights),
    [weights]
  );

  const maxScore = Math.max(10, ...scored.map((s) => Math.abs(s.totalReward)));

  return (
    <WidgetContainer
      title="Reward Shaping & Reward Hacking Lab"
      description="Tune the four reward weights for a 2D walker and see which emergent behavior maximizes the total score—RL always optimizes what you wrote, not what you meant."
      prompt="Start on 'Speed only'—the optimizer chooses a Faceplant Lunger that dives forward fast and crashes. Try 'High survival' (freezes like a statue) and 'Free torque' (violent flailing) before tuning a genuine Balanced Walker."
      onReset={() => setWeights(DEFAULT_REWARD_WEIGHTS)}
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            winner.profile.isHack
              ? "bg-warning/15 text-warning"
              : "bg-success/15 text-success"
          }`}
        >
          {winner.profile.isHack ? "Reward Hacked" : "Healthy Gait"}
        </span>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setWeights(p.weights)}
              className="min-h-8 rounded-md border border-border bg-surface px-3 text-xs font-medium text-muted transition-colors hover:border-foreground/25 hover:text-foreground"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <StickWalkerScene behavior={winner.profile.id} phase={phase} />
        </div>

        <p className="rounded-lg border border-border bg-surface/60 px-3.5 py-2.5 text-xs leading-relaxed text-foreground/90">
          <strong className="text-foreground">{winner.profile.name}:</strong>{" "}
          {winner.profile.tagline}
        </p>

        {/* Scoreboard across all 4 candidate behaviors */}
        <div className="space-y-2 rounded-lg border border-border bg-surface p-3">
          {scored.map((s) => {
            const isWin = s.profile.id === winner.profile.id;
            const barPct = Math.max(
              4,
              Math.min(100, (Math.max(0, s.totalReward) / maxScore) * 100)
            );
            return (
              <div key={s.profile.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={
                      isWin
                        ? "font-semibold text-foreground"
                        : "text-muted"
                    }
                  >
                    {s.profile.name} {isWin ? "★ Winner" : ""}
                  </span>
                  <span className="font-mono text-xs text-foreground">
                    {s.totalReward.toFixed(1)} pts
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-border">
                  <div
                    className={`h-full transition-all duration-150 ${
                      isWin
                        ? s.profile.isHack
                          ? "bg-warning"
                          : "bg-success"
                        : "bg-slate-600"
                    }`}
                    style={{ width: `${barPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Forward Velocity (+)"
            value={weights.forwardWeight}
            min={0}
            max={4}
            step={0.1}
            formatValue={(v) => v.toFixed(1)}
            onChange={(v) => setWeights((w) => ({ ...w, forwardWeight: v }))}
          />
          <SliderControl
            label="Upright Posture (+)"
            value={weights.uprightWeight}
            min={0}
            max={4}
            step={0.1}
            formatValue={(v) => v.toFixed(1)}
            onChange={(v) => setWeights((w) => ({ ...w, uprightWeight: v }))}
          />
          <SliderControl
            label="Torque Energy Penalty (−)"
            value={weights.energyPenalty}
            min={0}
            max={2.5}
            step={0.05}
            formatValue={(v) => v.toFixed(2)}
            onChange={(v) => setWeights((w) => ({ ...w, energyPenalty: v }))}
          />
          <SliderControl
            label="Alive / Survival Bonus (+)"
            value={weights.aliveBonus}
            min={0}
            max={4}
            step={0.1}
            formatValue={(v) => v.toFixed(1)}
            onChange={(v) => setWeights((w) => ({ ...w, aliveBonus: v }))}
          />
        </div>
      </div>
    </WidgetContainer>
  );
}
