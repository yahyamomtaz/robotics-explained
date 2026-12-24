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
    ink: "#93c5fd",
    slugs: ["sense-think-act", "pid-control", "frames-and-transforms"],
  },
  {
    title: "Kinematics & estimation",
    promise:
      "How robot arms solve reachability and how filtering turns noisy, drifting sensors into trustworthy beliefs.",
    accent: "#8b5cf6",
    ink: "#c4b5fd",
    slugs: ["kinematics", "sensors-and-noise", "state-estimation"],
  },
  {
    title: "Mapping, planning & contact",
    promise:
      "How robots build consistent maps, plan collision-free paths in joint space, and manipulate real physical objects.",
    accent: "#f59e0b",
    ink: "#fcd34d",
    slugs: ["mapping-and-slam", "path-planning", "dynamics-and-contact"],
  },
  {
    title: "Learning to move",
    promise:
      "How policies learn directly in fast simulators and survive the jump onto physical hardware.",
    accent: "#10b981",
    ink: "#6ee7b7",
    slugs: ["learning-to-move"],
  },
];

export const widgetCounts: Record<string, number> = {
  "sense-think-act": 3,
  "pid-control": 3,
  "frames-and-transforms": 3,
  kinematics: 3,
  "sensors-and-noise": 2,
  "state-estimation": 2,
  "mapping-and-slam": 2,
  "path-planning": 2,
  "dynamics-and-contact": 2,
  "learning-to-move": 2,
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
