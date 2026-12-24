"use client";

import dynamic from "next/dynamic";
import { WidgetSkeleton } from "@/components/widgets/shared/WidgetPrimitives";

export const SimToRealGapLab = dynamic(
  () => import("@/components/widgets/learning-to-move/SimToRealGapLab"),
  {
    ssr: false,
    loading: () => (
      <WidgetSkeleton title="Sim-to-Real Gap & Domain Randomization" />
    ),
  }
);

export const RewardHackingDemo = dynamic(
  () => import("@/components/widgets/learning-to-move/RewardHackingDemo"),
  {
    ssr: false,
    loading: () => (
      <WidgetSkeleton title="Reward Shaping & Reward Hacking Lab" />
    ),
  }
);
