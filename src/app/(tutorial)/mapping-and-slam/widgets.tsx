"use client";

import dynamic from "next/dynamic";
import { WidgetSkeleton } from "@/components/widgets/shared/WidgetPrimitives";

export const OccupancyGridPainter = dynamic(
  () => import("@/components/widgets/mapping-and-slam/OccupancyGridPainter"),
  {
    ssr: false,
    loading: () => <WidgetSkeleton title="Log-Odds Occupancy Grid Mapper" />,
  }
);

export const LoopClosureSnap = dynamic(
  () => import("@/components/widgets/mapping-and-slam/LoopClosureSnap"),
  {
    ssr: false,
    loading: () => <WidgetSkeleton title="Pose-Graph Loop Closure Snap" />,
  }
);
