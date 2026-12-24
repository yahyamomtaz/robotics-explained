"use client";

import { useMemo, useState } from "react";
import {
  DEFAULT_GRASP_PARAMS,
  type GraspParams,
  evaluateParallelGrasp,
} from "@/lib/sim/dynamics";
import {
  SliderControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 540;
const SVG_H = 260;

export default function FrictionConeGrasp() {
  const [params, setParams] = useState<GraspParams>(DEFAULT_GRASP_PARAMS);

  const analysis = useMemo(() => evaluateParallelGrasp(params), [params]);

  const cx = SVG_W / 2;
  const cy = SVG_H / 2 + 8;
  const blockW = 136;
  const blockH = 112;

  // Map comOffsetM (-0.08 .. +0.08 m) into pixels along the block's horizontal shift
  // (pinch fingers stay fixed at cx +/- blockW/2, block shifts relative to pinch line!)
  const offsetPx = (params.comOffsetM / 0.08) * 34;
  const tiltDeg =
    analysis.outcome === "rotate"
      ? params.comOffsetM >= 0
        ? 18
        : -18
      : 0;
  const slipOffsetY = analysis.outcome === "slip" ? 28 : 0;

  // Friction cone geometry at left and right finger contacts
  const coneLen = 46;
  const coneSpread = Math.min(44, coneLen * params.frictionMu);
  const leftContactX = cx - blockW / 2;
  const rightContactX = cx + blockW / 2;
  const contactY = cy;

  const badge =
    analysis.outcome === "stable"
      ? { label: "Stable lift", cls: "bg-success/10 text-success" }
      : analysis.outcome === "slip"
        ? { label: "Slips downward!", cls: "bg-error/10 text-error" }
        : { label: "Tips / rotates out!", cls: "bg-warning/10 text-warning" };

  return (
    <WidgetContainer
      title="Coulomb Friction Cones & Parallel Grasp"
      description="Two gripper pads pinch a rigid block with normal force Fn and friction coefficient μ. Gravity pulls at the Center of Mass (CoM)."
      prompt="Start with a stable grasp, then lower Friction μ (like gripping wet glass) to watch the friction cones narrow until the block slips. Next restore μ and slide Grasp Offset away from the CoM—even strong friction lets gravity torque the block out of the fingers."
      onReset={() => setParams(DEFAULT_GRASP_PARAMS)}
      headerRight={
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
        >
          {badge.label}
        </span>
      }
    >
      <div className="space-y-4">
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="Parallel jaw gripper pinching a block with friction cones and center of mass forces"
          >
            {/* Gripper fingers */}
            <rect
              x={leftContactX - 24}
              y={contactY - 22}
              width={24}
              height={44}
              rx={4}
              fill="#334155"
              stroke="#94a3b8"
              strokeWidth={1.5}
            />
            <rect
              x={rightContactX}
              y={contactY - 22}
              width={24}
              height={44}
              rx={4}
              fill="#334155"
              stroke="#94a3b8"
              strokeWidth={1.5}
            />

            {/* Normal squeeze arrows */}
            <line
              x1={leftContactX - 58}
              y1={contactY}
              x2={leftContactX - 28}
              y2={contactY}
              stroke="#60a5fa"
              strokeWidth={3}
            />
            <polygon
              points={`${leftContactX - 24},${contactY} ${leftContactX - 33},${contactY - 5} ${leftContactX - 33},${contactY + 5}`}
              fill="#60a5fa"
            />
            <line
              x1={rightContactX + 58}
              y1={contactY}
              x2={rightContactX + 28}
              y2={contactY}
              stroke="#60a5fa"
              strokeWidth={3}
            />
            <polygon
              points={`${rightContactX + 24},${contactY} ${rightContactX + 33},${contactY - 5} ${rightContactX + 33},${contactY + 5}`}
              fill="#60a5fa"
            />

            {/* Block (shifts/tilts visually on slip or rotation failure) */}
            <g
              transform={`translate(${cx}, ${cy + slipOffsetY}) rotate(${tiltDeg})`}
            >
              <rect
                x={-blockW / 2}
                y={-blockH / 2}
                width={blockW}
                height={blockH}
                rx={6}
                fill={
                  analysis.outcome === "stable"
                    ? "#1e293b"
                    : analysis.outcome === "slip"
                      ? "#451a1a"
                      : "#422c0c"
                }
                stroke={
                  analysis.outcome === "stable"
                    ? "#34d399"
                    : analysis.outcome === "slip"
                      ? "#f87171"
                      : "#fbbf24"
                }
                strokeWidth={2}
              />

              {/* Center of mass marker + weight arrow */}
              <g transform={`translate(${offsetPx}, 0)`}>
                <circle cx={0} cy={0} r={6} fill="#fbbf24" stroke="#0f141f" strokeWidth={1.5} />
                <line x1={0} y1={6} x2={0} y2={42} stroke="#f87171" strokeWidth={2.5} />
                <polygon points="-5,38 5,38 0,47" fill="#f87171" />
                <text
                  x={0}
                  y={-12}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill="#fcd34d"
                >
                  CoM ({analysis.weightN.toFixed(1)} N)
                </text>
              </g>
            </g>

            {/* Left & Right Coulomb friction cones */}
            <polygon
              points={`${leftContactX},${contactY} ${leftContactX + coneLen},${contactY - coneSpread} ${leftContactX + coneLen},${contactY + coneSpread}`}
              fill="#34d399"
              fillOpacity={0.22}
              stroke="#34d399"
              strokeWidth={1.25}
              strokeDasharray="3 2"
            />
            <polygon
              points={`${rightContactX},${contactY} ${rightContactX - coneLen},${contactY - coneSpread} ${rightContactX - coneLen},${contactY + coneSpread}`}
              fill="#34d399"
              fillOpacity={0.22}
              stroke="#34d399"
              strokeWidth={1.25}
              strokeDasharray="3 2"
            />

            <text
              x={14}
              y={20}
              fontSize={10}
              fill="#94a3b8"
              className="font-mono"
            >
              Friction cone half-angle: {analysis.coneHalfAngleDeg.toFixed(1)}°
            </text>
          </svg>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface p-3 text-center">
          <div>
            <div className="text-[11px] font-medium text-muted">
              Max Upward Friction (2μFn) vs Weight
            </div>
            <div className="font-mono text-xs font-semibold text-foreground">
              {analysis.maxFrictionForceN.toFixed(1)} N vs{" "}
              {analysis.weightN.toFixed(1)} N
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-muted">
              Gravity Torque vs Pad Resistance
            </div>
            <div className="font-mono text-xs font-semibold text-foreground">
              {analysis.gravityTorqueNm.toFixed(2)} vs{" "}
              {analysis.maxResistTorqueNm.toFixed(2)} N·m
            </div>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Squeeze Force (Fn)"
            value={params.squeezeForceN}
            min={2}
            max={30}
            step={1}
            formatValue={(v) => `${v} N`}
            onChange={(v) => setParams((p) => ({ ...p, squeezeForceN: v }))}
          />
          <SliderControl
            label="Friction Coefficient (μ)"
            value={params.frictionMu}
            min={0.1}
            max={1.0}
            step={0.05}
            formatValue={(v) => v.toFixed(2)}
            onChange={(v) => setParams((p) => ({ ...p, frictionMu: v }))}
          />
          <SliderControl
            label="CoM Horizontal Offset"
            value={params.comOffsetM}
            min={-0.08}
            max={0.08}
            step={0.005}
            formatValue={(v) => `${(v * 100).toFixed(1)} cm`}
            onChange={(v) => setParams((p) => ({ ...p, comOffsetM: v }))}
          />
          <SliderControl
            label="Block Mass"
            value={params.blockMassKg}
            min={0.5}
            max={3.0}
            step={0.1}
            formatValue={(v) => `${v.toFixed(1)} kg`}
            onChange={(v) => setParams((p) => ({ ...p, blockMassKg: v }))}
          />
        </div>
      </div>
    </WidgetContainer>
  );
}
