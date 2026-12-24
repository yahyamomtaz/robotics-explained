"use client";

import dynamic from "next/dynamic";
import { WidgetSkeleton } from "@/components/widgets/shared/WidgetPrimitives";

export const CSpaceMirror = dynamic(
  () => import("@/components/widgets/path-planning/CSpaceMirror"),
  {
    ssr: false,
    loading: () => (
      <WidgetSkeleton title="Workspace vs. Configuration Space (C-Space)" />
    ),
  }
);

export const GridVsRRT = dynamic(
  () => import("@/components/widgets/path-planning/GridVsRRT"),
  {
    ssr: false,
    loading: () => (
      <WidgetSkeleton title="Dijkstra vs. A* vs. RRT* Path Planners" />
    ),
  }
);
