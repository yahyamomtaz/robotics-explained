"use client";

import dynamic from "next/dynamic";
import { WidgetSkeleton } from "@/components/widgets/shared/WidgetPrimitives";

export const OpenLoopRover = dynamic(
  () => import("@/components/widgets/sense-think-act/OpenLoopRover"),
  {
    ssr: false,
    loading: () => <WidgetSkeleton title="Open-Loop Rover vs. Real Floor" />,
  }
);

export const BangBangChatter = dynamic(
  () => import("@/components/widgets/sense-think-act/BangBangChatter"),
  {
    ssr: false,
    loading: () => <WidgetSkeleton title="Bang-Bang Control & Chattering" />,
  }
);

export const LoopRateExplorer = dynamic(
  () => import("@/components/widgets/sense-think-act/LoopRateExplorer"),
  {
    ssr: false,
    loading: () => <WidgetSkeleton title="Control Loop Frequency Explorer" />,
  }
);
