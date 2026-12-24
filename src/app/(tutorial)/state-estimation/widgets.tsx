"use client";

import dynamic from "next/dynamic";
import { WidgetSkeleton } from "@/components/widgets/shared/WidgetPrimitives";

export const KalmanFusionSandbox = dynamic(
  () => import("@/components/widgets/state-estimation/KalmanFusionSandbox"),
  {
    ssr: false,
    loading: () => (
      <WidgetSkeleton title="1D Kalman Filter: Predict–Update Fusion" />
    ),
  }
);

export const HallwayParticleFilter = dynamic(
  () => import("@/components/widgets/state-estimation/HallwayParticleFilter"),
  {
    ssr: false,
    loading: () => (
      <WidgetSkeleton title="Kidnapped Robot: Hallway Particle Filter" />
    ),
  }
);
