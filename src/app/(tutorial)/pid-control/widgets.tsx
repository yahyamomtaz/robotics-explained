"use client";

import dynamic from "next/dynamic";
import { WidgetSkeleton } from "@/components/widgets/shared/WidgetPrimitives";

export const HoverDronePID = dynamic(
  () => import("@/components/widgets/pid-control/HoverDronePID"),
  {
    ssr: false,
    loading: () => <WidgetSkeleton title="1D Hover Drone PID Playground" />,
  }
);

export const WindupTrap = dynamic(
  () => import("@/components/widgets/pid-control/WindupTrap"),
  {
    ssr: false,
    loading: () => (
      <WidgetSkeleton title="Integrator Windup & Anti-Windup Clamping" />
    ),
  }
);

export const LatencyBreaker = dynamic(
  () => import("@/components/widgets/pid-control/LatencyBreaker"),
  {
    ssr: false,
    loading: () => <WidgetSkeleton title="Sensor Latency Breaker" />,
  }
);
