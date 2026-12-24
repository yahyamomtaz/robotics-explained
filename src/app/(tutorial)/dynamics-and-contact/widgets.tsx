"use client";

import dynamic from "next/dynamic";
import { WidgetSkeleton } from "@/components/widgets/shared/WidgetPrimitives";

export const TorqueAndGravityArm = dynamic(
  () => import("@/components/widgets/dynamics-and-contact/TorqueAndGravityArm"),
  {
    ssr: false,
    loading: () => (
      <WidgetSkeleton title="2-Link Arm Dynamics & Gravity Compensation" />
    ),
  }
);

export const FrictionConeGrasp = dynamic(
  () => import("@/components/widgets/dynamics-and-contact/FrictionConeGrasp"),
  {
    ssr: false,
    loading: () => (
      <WidgetSkeleton title="Coulomb Friction Cones & Parallel Grasp" />
    ),
  }
);
