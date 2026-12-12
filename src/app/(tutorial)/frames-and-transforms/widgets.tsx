"use client";

import dynamic from "next/dynamic";
import { WidgetSkeleton } from "@/components/widgets/shared/WidgetPrimitives";

export const TransformOrderLab = dynamic(
  () => import("@/components/widgets/frames-and-transforms/TransformOrderLab"),
  {
    ssr: false,
    loading: () => <WidgetSkeleton title="Transform Order Lab (SE(2))" />,
  }
);

export const SensorToWorldMapper = dynamic(
  () =>
    import("@/components/widgets/frames-and-transforms/SensorToWorldMapper"),
  {
    ssr: false,
    loading: () => (
      <WidgetSkeleton title="Sensor → Base → World Frame Chain" />
    ),
  }
);

export const GimbalLockPreview = dynamic(
  () => import("@/components/widgets/frames-and-transforms/GimbalLockPreview"),
  {
    ssr: false,
    loading: () => <WidgetSkeleton title="3D Euler Gimbal Lock Explorer" />,
  }
);
