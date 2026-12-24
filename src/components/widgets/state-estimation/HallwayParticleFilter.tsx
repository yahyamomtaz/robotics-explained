"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  DOOR_HALF_WIDTH,
  HALLWAY_DOORS,
  HALLWAY_LENGTH,
  type Particle,
  createUniformParticles,
  isAtDoor,
  particleStats,
  predictParticles,
  updateAndResampleParticles,
} from "@/lib/sim/particleFilter";
import {
  ToggleControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 580;
const SVG_H = 195;
const PAD_X = 22;
const PARTICLE_COUNT = 260;

function mapX(x: number): number {
  return PAD_X + (x / HALLWAY_LENGTH) * (SVG_W - PAD_X * 2);
}

export default function HallwayParticleFilter() {
  const stepCounterRef = useRef(100);
  const [trueX, setTrueX] = useState(4.0); // Starts right in front of Door 1
  const [particles, setParticles] = useState<Particle[]>(() =>
    createUniformParticles(PARTICLE_COUNT, 7)
  );
  const [revealTruth, setRevealTruth] = useState(true);
  const [lastObs, setLastObs] = useState<boolean | null>(null);

  const handleReset = useCallback(() => {
    stepCounterRef.current = 100;
    setTrueX(4.0);
    setParticles(createUniformParticles(PARTICLE_COUNT, 7));
    setLastObs(null);
  }, []);

  const senseOnly = useCallback(() => {
    const obs = isAtDoor(trueX);
    stepCounterRef.current += 1;
    setParticles((prev) =>
      updateAndResampleParticles(prev, obs, stepCounterRef.current)
    );
    setLastObs(obs);
  }, [trueX]);

  const moveAndSense = useCallback(
    (dx: number) => {
      const nextTrue = Math.max(
        0.6,
        Math.min(HALLWAY_LENGTH - 0.6, trueX + dx)
      );
      const actualDx = nextTrue - trueX;
      const obs = isAtDoor(nextTrue);
      stepCounterRef.current += 1;
      const seedA = stepCounterRef.current;
      stepCounterRef.current += 1;
      const seedB = stepCounterRef.current;

      setTrueX(nextTrue);
      setLastObs(obs);
      setParticles((prev) => {
        const moved = predictParticles(prev, actualDx, 0.22, seedA);
        return updateAndResampleParticles(moved, obs, seedB);
      });
    },
    [trueX]
  );

  const kidnapRobot = useCallback(() => {
    // Teleport true robot to a different door without resetting particles!
    const otherDoors = HALLWAY_DOORS.filter((d) => Math.abs(d - trueX) > 2);
    const target = otherDoors[stepCounterRef.current % otherDoors.length] ?? 16;
    stepCounterRef.current += 1;
    setTrueX(target);
    setLastObs(null);
  }, [trueX]);

  const stats = useMemo(() => particleStats(particles), [particles]);

  // Build 40-bin histogram for clean density display
  const bins = useMemo(() => {
    const binCount = 40;
    const counts = new Array<number>(binCount).fill(0);
    for (const p of particles) {
      const idx = Math.min(
        binCount - 1,
        Math.max(0, Math.floor((p.x / HALLWAY_LENGTH) * binCount))
      );
      counts[idx] += 1;
    }
    const maxCount = Math.max(1, ...counts);
    return counts.map((c) => c / maxCount);
  }, [particles]);

  const localized = stats.stdDev < 1.3;

  return (
    <WidgetContainer
      title="Kidnapped Robot: Hallway Particle Filter"
      description="The hallway has three identical doors at 4 m, 9 m, and 16 m (5 m gap, then 7 m gap). The robot starts at an unknown spot with only a door sensor."
      prompt="Tap Sense Door first—particles split into 3 equal clusters because all three doors look identical. Now tap Drive +5 m Right: seeing a second door exactly 5 m later breaks the symmetry and collapses all particles onto 9 m."
      onReset={handleReset}
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
            localized
              ? "bg-success/10 text-success"
              : "bg-surface text-muted ring-1 ring-inset ring-border"
          }`}
        >
          {localized
            ? `Localized (μ = ${stats.mean.toFixed(1)} m)`
            : `Spread σ = ${stats.stdDev.toFixed(1)} m`}
        </span>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={senseOnly}
            className="min-h-8 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-accent-dark"
          >
            Sense Door
          </button>
          <button
            type="button"
            onClick={() => moveAndSense(-1.0)}
            className="min-h-8 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:border-foreground/25"
          >
            ← −1 m
          </button>
          <button
            type="button"
            onClick={() => moveAndSense(1.0)}
            className="min-h-8 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:border-foreground/25"
          >
            +1 m →
          </button>
          <button
            type="button"
            onClick={() => moveAndSense(5.0)}
            className="min-h-8 rounded-md bg-success px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:opacity-90"
          >
            Drive +5 m Right
          </button>
          <button
            type="button"
            onClick={kidnapRobot}
            className="ml-auto min-h-8 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-muted hover:border-foreground/25 hover:text-foreground"
          >
            Kidnap Robot
          </button>
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="Hallway with three identical doors and particle filter hypotheses"
          >
            {/* Hallway top wall & doors */}
            <rect
              x={PAD_X}
              y={18}
              width={SVG_W - PAD_X * 2}
              height={66}
              rx={4}
              fill="#0b0e14"
              stroke="#334155"
              strokeWidth={1.5}
            />
            {HALLWAY_DOORS.map((doorX, idx) => {
              const x1 = mapX(doorX - DOOR_HALF_WIDTH);
              const x2 = mapX(doorX + DOOR_HALF_WIDTH);
              return (
                <g key={doorX}>
                  <rect
                    x={x1}
                    y={16}
                    width={x2 - x1}
                    height={10}
                    rx={2}
                    fill="#fbbf24"
                  />
                  <rect
                    x={x1}
                    y={26}
                    width={x2 - x1}
                    height={58}
                    fill="#f59e0b"
                    opacity={0.14}
                  />
                  <text
                    x={(x1 + x2) / 2}
                    y={12}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontWeight={600}
                    fill="#fcd34d"
                  >
                    Door {idx + 1} ({doorX}m)
                  </text>
                </g>
              );
            })}

            {/* Particles scattered inside hallway */}
            {particles.map((p, idx) => {
              // Deterministic vertical lane per particle index for readability
              const py = 36 + ((idx * 37) % 40);
              return (
                <circle
                  key={idx}
                  cx={mapX(p.x)}
                  cy={py}
                  r={2.1}
                  fill="#3b82f6"
                  fillOpacity={0.65}
                />
              );
            })}

            {/* True robot marker */}
            {revealTruth && (
              <g transform={`translate(${mapX(trueX)}, 56)`}>
                <circle
                  cx={0}
                  cy={0}
                  r={9}
                  fill="#e6ebf5"
                  stroke="#0f141f"
                  strokeWidth={2}
                />
                <polygon points="4,-3 10,0 4,3" fill="#10b981" />
              </g>
            )}

            {/* Belief density histogram underneath */}
            <text x={PAD_X} y={102} fontSize={10} fontWeight={600} fill="#94a3b8">
              Particle density belief{" "}
              {lastObs === null
                ? ""
                : lastObs
                  ? "· Sensor: DOOR DETECTED"
                  : "· Sensor: WALL (no door)"}
            </text>
            {bins.map((frac, idx) => {
              const bw = (SVG_W - PAD_X * 2) / bins.length;
              const bh = frac * 54;
              return (
                <rect
                  key={idx}
                  x={PAD_X + idx * bw + 0.5}
                  y={166 - bh}
                  width={Math.max(1, bw - 1.5)}
                  height={bh}
                  rx={1.5}
                  fill="#3b82f6"
                  fillOpacity={0.75}
                />
              );
            })}

            {[0, 4, 9, 16, 20].map((tick) => (
              <text
                key={tick}
                x={mapX(tick)}
                y={184}
                textAnchor="middle"
                fontSize={10}
                fill="#6b7280"
                className="font-mono"
              >
                {tick}m
              </text>
            ))}
          </svg>
        </div>

        <ToggleControl
          label="Reveal True Robot Position"
          description="Hide to experience what the robot's software actually sees"
          checked={revealTruth}
          onChange={setRevealTruth}
        />
      </div>
    </WidgetContainer>
  );
}
