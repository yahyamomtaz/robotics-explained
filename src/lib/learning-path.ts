export interface LearningPart {
  title: string;
  promise: string;
  /** Hex colour used for this part's illustrations and accents. */
  accent: string;
  /** A darker shade of accent, readable as text on a white background. */
  ink: string;
  slugs: string[];
}

export const learningPath: LearningPart[] = [
  {
    title: "Control & geometry",
    promise:
      "Why open-loop scripts drift in physics, how feedback stabilizes motion, and how coordinate frames chain together.",
    accent: "#3b82f6",
    ink: "#1d4ed8",
    slugs: ["sense-think-act", "pid-control", "frames-and-transforms"],
  },
  {
    title: "Kinematics & estimation",
    promise:
      "How robot arms solve reachability and how filtering turns noisy, drifting sensors into trustworthy beliefs.",
    accent: "#8b5cf6",
    ink: "#6d28d9",
    slugs: ["kinematics", "sensors-and-noise", "state-estimation"],
  },
  {
    title: "Mapping, planning & contact",
    promise:
      "How robots build consistent maps, plan collision-free paths in joint space, and manipulate real physical objects.",
    accent: "#f59e0b",
    ink: "#b45309",
    slugs: ["mapping-and-slam", "path-planning", "dynamics-and-contact"],
  },
  {
    title: "Learning to move",
    promise:
      "How policies learn directly in fast simulators and survive the jump onto physical hardware.",
    accent: "#10b981",
    ink: "#047857",
    slugs: ["learning-to-move"],
  },
];

export const widgetCounts: Record<string, number> = {
  "sense-think-act": 3,
  "pid-control": 3,
  "frames-and-transforms": 3,
};

export function getWidgetCount(slug: string): number {
  return widgetCounts[slug] ?? 0;
}

export function getPartOf(
  slug: string
): { part: LearningPart; number: number } | undefined {
  const i = learningPath.findIndex((p) => p.slugs.includes(slug));
  return i === -1 ? undefined : { part: learningPath[i], number: i + 1 };
}
