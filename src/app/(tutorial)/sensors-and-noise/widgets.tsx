"use client";

import dynamic from "next/dynamic";
import { WidgetSkeleton } from "@/components/widgets/shared/WidgetPrimitives";

export const DeadReckoningDrift = dynamic(
  () => import("@/components/widgets/sensors-and-noise/DeadReckoningDrift"),
  {
    ssr: false,
    loading: () => (
      <WidgetSkeleton title="Dead Reckoning Drift on a Closed Square Loop" />
    ),
  }
);

export const NoiseVsBiasLab = dynamic(
  () => import("@/components/widgets/sensors-and-noise/NoiseVsBiasLab"),
  {
    ssr: false,
    loading: () => (
      <WidgetSkeleton title="Noise vs. Bias & Moving-Average Lag" />
    ),
  }
);
