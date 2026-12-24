"use client";

import dynamic from "next/dynamic";
import { WidgetSkeleton } from "@/components/widgets/shared/WidgetPrimitives";

export const ForwardArmBuilder = dynamic(
  () => import("@/components/widgets/kinematics/ForwardArmBuilder"),
  {
    ssr: false,
    loading: () => <WidgetSkeleton title="Forward Kinematics Arm Builder" />,
  }
);

export const InverseKinematicsTug = dynamic(
  () => import("@/components/widgets/kinematics/InverseKinematicsTug"),
  {
    ssr: false,
    loading: () => (
      <WidgetSkeleton title="Inverse Kinematics Tug & Singularities" />
    ),
  }
);

export const RedundantArmReach = dynamic(
  () => import("@/components/widgets/kinematics/RedundantArmReach"),
  {
    ssr: false,
    loading: () => (
      <WidgetSkeleton title="Redundant 4-Link Arm & Null-Space Motion" />
    ),
  }
);
