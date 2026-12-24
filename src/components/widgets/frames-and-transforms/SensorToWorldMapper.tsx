"use client";

import { useCallback, useMemo, useState } from "react";
import {
  type Vec2,
  degToRad,
  invertRigidMat3,
  mapSensorPointToWorld,
  poseToMat3,
  transformPoint,
} from "@/lib/sim/transforms";
import {
  SliderControl,
  ToggleControl,
  WidgetContainer,
} from "@/components/widgets/shared/WidgetPrimitives";

const SVG_W = 600;
const SVG_H = 300;
const X_MIN = 0;
const X_MAX = 8;
const Y_MIN = 0;
const Y_MAX = 4;

function toSvgX(x: number): number {
  return ((x - X_MIN) / (X_MAX - X_MIN)) * SVG_W;
}

function toSvgY(y: number): number {
  return SVG_H - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * SVG_H;
}

function fromSvg(clientX: number, clientY: number, rect: DOMRect): Vec2 {
  const sx = ((clientX - rect.left) / rect.width) * SVG_W;
  const sy = ((clientY - rect.top) / rect.height) * SVG_H;
  return {
    x: X_MIN + (sx / SVG_W) * (X_MAX - X_MIN),
    y: Y_MIN + ((SVG_H - sy) / SVG_H) * (Y_MAX - Y_MIN),
  };
}

export default function SensorToWorldMapper() {
  const [roverX, setRoverX] = useState(2.6);
  const [roverY, setRoverY] = useState(1.6);
  const [roverDeg, setRoverDeg] = useState(25);
  const [sensorDeg, setSensorDeg] = useState(-30);
  const [obstacleWorld, setObstacleWorld] = useState<Vec2>({ x: 5.4, y: 2.3 });
  const [showBuggyPlot, setShowBuggyPlot] = useState(false);

  const sensorInBase = useMemo(
    () => ({ x: 0.55, y: 0.25, theta: degToRad(sensorDeg) }),
    [sensorDeg]
  );

  const baseInWorld = useMemo(
    () => ({ x: roverX, y: roverY, theta: degToRad(roverDeg) }),
    [roverX, roverY, roverDeg]
  );

  const { pointInSensor, pointInBase, sensorOriginWorld, buggyWorldPoint } =
    useMemo(() => {
      const tWorldBase = poseToMat3(baseInWorld);
      const tBaseSensor = poseToMat3(sensorInBase);
      const sensorOrigin = transformPoint(tWorldBase, {
        x: sensorInBase.x,
        y: sensorInBase.y,
      });

      // Compute true sensor reading by inverting world -> sensor onto obstacleWorld.
      const fwdDummy = mapSensorPointToWorld(baseInWorld, sensorInBase, {
        x: 0,
        y: 0,
      });
      const tSensorWorld = invertRigidMat3(fwdDummy.tWorldSensor);
      const pSensor = transformPoint(tSensorWorld, obstacleWorld);
      const pBase = transformPoint(tBaseSensor, pSensor);

      // Common bug: forgetting the sensor's mount transform T_base_sensor and treating
      // sensor readings as if they were already in the rover's base frame.
      const buggyWorld = transformPoint(tWorldBase, pSensor);

      return {
        pointInSensor: pSensor,
        pointInBase: pBase,
        sensorOriginWorld: sensorOrigin,
        buggyWorldPoint: buggyWorld,
      };
    }, [baseInWorld, sensorInBase, obstacleWorld]);

  const handleSvgClick = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const worldPt = fromSvg(e.clientX, e.clientY, rect);
    setObstacleWorld({
      x: Math.max(0.3, Math.min(7.7, worldPt.x)),
      y: Math.max(0.3, Math.min(3.7, worldPt.y)),
    });
  }, []);

  const sensorWorldDeg = roverDeg + sensorDeg;

  return (
    <WidgetContainer
      title="Sensor → Base → World Frame Chain"
      description="Tap anywhere on the map to move the obstacle. Watch how the same physical point has three different coordinate pairs across the LiDAR, rover base, and world frames."
      prompt="Tap around the map, then rotate the Rover Heading or LiDAR Mount Angle. Toggle 'Show Buggy Map' to see where the obstacle lands if your code forgets T_base←lidar."
      onReset={() => {
        setRoverX(2.6);
        setRoverY(1.6);
        setRoverDeg(25);
        setSensorDeg(-30);
        setObstacleWorld({ x: 5.4, y: 2.3 });
        setShowBuggyPlot(false);
      }}
    >
      <div className="space-y-4">
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            onClick={handleSvgClick}
            className="block h-auto w-full cursor-crosshair"
            role="img"
            aria-label="Interactive 2D map showing world, rover base, and angled LiDAR coordinate frames"
          >
            {[1, 2, 3, 4, 5, 6, 7].map((gx) => (
              <line
                key={`gx-${gx}`}
                x1={toSvgX(gx)}
                y1={0}
                x2={toSvgX(gx)}
                y2={SVG_H}
                stroke="#1e293b"
                strokeWidth={1}
              />
            ))}
            {[1, 2, 3].map((gy) => (
              <line
                key={`gy-${gy}`}
                x1={0}
                y1={toSvgY(gy)}
                x2={SVG_W}
                y2={toSvgY(gy)}
                stroke="#1e293b"
                strokeWidth={1}
              />
            ))}

            {/* Laser ray from LiDAR to obstacle */}
            <line
              x1={toSvgX(sensorOriginWorld.x)}
              y1={toSvgY(sensorOriginWorld.y)}
              x2={toSvgX(obstacleWorld.x)}
              y2={toSvgY(obstacleWorld.y)}
              stroke="#3b82f6"
              strokeWidth={1.75}
              strokeDasharray="5 3"
            />

            {/* Rover chassis + base axes */}
            <g
              transform={`translate(${toSvgX(roverX)}, ${toSvgY(roverY)}) rotate(${-roverDeg})`}
            >
              <rect
                x={-26}
                y={-18}
                width={52}
                height={36}
                rx={6}
                fill="#e6ebf5"
                fillOpacity={0.12}
                stroke="#e6ebf5"
                strokeWidth={1.75}
              />
              {/* Base frame X (red) and Y (green) */}
              <line x1={0} y1={0} x2={34} y2={0} stroke="#f87171" strokeWidth={2} />
              <line x1={0} y1={0} x2={0} y2={-28} stroke="#34d399" strokeWidth={2} />
              <circle cx={0} cy={0} r={3} fill="#e6ebf5" />
            </g>

            {/* Off-center LiDAR mount + sensor axes */}
            <g
              transform={`translate(${toSvgX(sensorOriginWorld.x)}, ${toSvgY(sensorOriginWorld.y)}) rotate(${-sensorWorldDeg})`}
            >
              <line x1={0} y1={0} x2={24} y2={0} stroke="#60a5fa" strokeWidth={2} />
              <line x1={0} y1={0} x2={0} y2={-18} stroke="#a78bfa" strokeWidth={2} />
              <circle cx={0} cy={0} r={5} fill="#3b82f6" stroke="#0f141f" strokeWidth={1.5} />
            </g>

            {/* Buggy obstacle estimate (omitting T_base_lidar) */}
            {showBuggyPlot && (
              <g>
                <circle
                  cx={toSvgX(buggyWorldPoint.x)}
                  cy={toSvgY(buggyWorldPoint.y)}
                  r={7}
                  fill="#ef4444"
                  fillOpacity={0.2}
                  stroke="#ef4444"
                  strokeWidth={2}
                  strokeDasharray="3 2"
                />
                <text
                  x={toSvgX(buggyWorldPoint.x)}
                  y={toSvgY(buggyWorldPoint.y) - 11}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill="#ef4444"
                >
                  Buggy map point
                </text>
              </g>
            )}

            {/* True obstacle */}
            <circle
              cx={toSvgX(obstacleWorld.x)}
              cy={toSvgY(obstacleWorld.y)}
              r={7}
              fill="#fbbf24"
              stroke="#0f141f"
              strokeWidth={2}
            />
            <text
              x={toSvgX(obstacleWorld.x)}
              y={toSvgY(obstacleWorld.y) - 11}
              textAnchor="middle"
              fontSize={10}
              fontWeight={600}
              fill="#e6ebf5"
            >
              Obstacle (tap to move)
            </text>
          </svg>
        </div>

        {/* Three coordinate representations */}
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-surface p-3">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent-dark">
              1. LiDAR frame (raw)
            </div>
            <div className="mt-1 font-mono text-sm font-semibold text-foreground">
              ({pointInSensor.x.toFixed(2)}, {pointInSensor.y.toFixed(2)}) m
            </div>
          </div>
          <div className="rounded-lg border border-border bg-surface p-3">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
              2. Base frame (T_base←lidar)
            </div>
            <div className="mt-1 font-mono text-sm font-semibold text-foreground">
              ({pointInBase.x.toFixed(2)}, {pointInBase.y.toFixed(2)}) m
            </div>
          </div>
          <div className="rounded-lg border border-border bg-surface p-3">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-success">
              3. World frame (T_world←base)
            </div>
            <div className="mt-1 font-mono text-sm font-semibold text-foreground">
              ({obstacleWorld.x.toFixed(2)}, {obstacleWorld.y.toFixed(2)}) m
            </div>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <SliderControl
            label="Rover Heading"
            value={roverDeg}
            min={-180}
            max={180}
            step={5}
            formatValue={(v) => `${v}°`}
            onChange={setRoverDeg}
          />
          <SliderControl
            label="LiDAR Mount Angle"
            value={sensorDeg}
            min={-90}
            max={90}
            step={5}
            formatValue={(v) => `${v}°`}
            onChange={setSensorDeg}
          />
          <ToggleControl
            label="Show Buggy Map (omit T_base←lidar)"
            description="Plot raw LiDAR coordinates directly in the rover base frame"
            checked={showBuggyPlot}
            onChange={setShowBuggyPlot}
          />
        </div>
      </div>
    </WidgetContainer>
  );
}
