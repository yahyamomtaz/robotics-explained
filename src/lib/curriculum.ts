export interface Chapter {
  id: number;
  slug: string;
  title: string;
  searchTitle?: string;
  subtitle: string;
  prerequisites: number[];
  description: string;
  ready?: boolean;
  section?: "intro" | "appendix";
}

export const chapters: Chapter[] = [
  {
    id: 0,
    slug: "introduction",
    title: "Introduction",
    subtitle: "How to use this guide",
    prerequisites: [],
    description:
      "An interactive, first-principles robotics guide for software engineers new to physical hardware, control loops, kinematics, and noisy sensors.",
    ready: true,
    section: "intro",
  },
  {
    id: 1,
    slug: "sense-think-act",
    title: "Sense, Think, Act",
    searchTitle: "Sense, Think, Act: Why Open-Loop Robotics Code Fails",
    subtitle: "Why open-loop code fails in physics",
    prerequisites: [],
    description:
      "Calling moveForward(2.0) does not work like mutating a variable. Explore wheel slip, closed-loop feedback, bang-bang chattering, and control loop frequency.",
    ready: true,
  },
  {
    id: 2,
    slug: "pid-control",
    title: "Feedback and PID Control",
    searchTitle: "PID Control for Robotics, Explained Interactively",
    subtitle: "Inertia, damping, windup, and latency",
    prerequisites: [1],
    description:
      "Why pushing harder causes oscillation, how P, I, and D terms stabilize physical motion, and how actuator saturation and sensor latency break tuned loops.",
    ready: true,
  },
  {
    id: 3,
    slug: "frames-and-transforms",
    title: "Coordinate Frames and Transforms",
    searchTitle: "Coordinate Frames and Rigid Transforms in Robotics",
    subtitle: "Why order matters in space",
    prerequisites: [1],
    description:
      "Chain homogeneous transforms between world, chassis, camera, and gripper frames—and discover why matrix order bugs and gimbal lock happen.",
    ready: true,
  },
  {
    id: 4,
    slug: "kinematics",
    title: "Forward and Inverse Kinematics",
    searchTitle: "Forward and Inverse Kinematics, Interactive",
    subtitle: "From joint angles to hand position and back",
    prerequisites: [3],
    description:
      "Forward kinematics is one clean chain; inverse kinematics exposes unreachable workspaces, multiple valid postures, and singularities.",
    ready: true,
  },
  {
    id: 5,
    slug: "sensors-and-noise",
    title: "Sensors, Noise, and Dead Reckoning",
    searchTitle: "Robot Sensors, IMU Drift, and Dead Reckoning",
    subtitle: "Why integrating tiny biases goes wrong fast",
    prerequisites: [1, 3],
    description:
      "Distinguish random jitter from systematic bias, watch IMU dead reckoning drift quadratically, and see why moving averages introduce lag.",
    ready: true,
  },
  {
    id: 6,
    slug: "state-estimation",
    title: "State Estimation",
    searchTitle: "Kalman Filters and Particle Filters for Robotics",
    subtitle: "Kalman and particle filters",
    prerequisites: [5],
    description:
      "Treat robot position as a probability distribution. Fuse two noisy sensors into a tighter estimate with predict-update recursion.",
    ready: true,
  },
  {
    id: 7,
    slug: "mapping-and-slam",
    title: "Mapping and SLAM",
    searchTitle: "Occupancy Grids and SLAM, Explained Interactively",
    subtitle: "Building a map while finding yourself in it",
    prerequisites: [3, 6],
    description:
      "Turn noisy LiDAR scans into log-odds occupancy grids and watch loop closure relax a drifting trajectory into a consistent map.",
    ready: true,
  },
  {
    id: 8,
    slug: "path-planning",
    title: "Path Planning and C-Space",
    searchTitle: "Configuration Space, A*, and RRT* in Robotics",
    subtitle: "Moving robots with real size and joints",
    prerequisites: [4, 7],
    description:
      "Map physical obstacles into Configuration Space so a robot shrinks to a point, then compare grid search against sampling-based RRT*.",
    ready: true,
  },
  {
    id: 9,
    slug: "dynamics-and-contact",
    title: "Dynamics, Friction, and Contact",
    searchTitle: "Robot Dynamics, Gravity Compensation, and Friction Cones",
    subtitle: "Torque, mass, and why contact is hard",
    prerequisites: [2, 4],
    description:
      "Move from geometry to forces. Add gravity compensation under payload mass and explore friction cones in robotic grasping.",
    ready: true,
  },
  {
    id: 10,
    slug: "learning-to-move",
    title: "Learning to Move",
    searchTitle: "Reinforcement Learning and Sim-to-Real in Robotics",
    subtitle: "Reinforcement learning and sim-to-real",
    prerequisites: [2, 5, 9],
    description:
      "See why policies overfit clean simulators, how reward shaping fails, and how domain randomization bridges simulation to physical hardware.",
    ready: true,
  },
  {
    id: 11,
    slug: "glossary",
    title: "Robotics Glossary",
    searchTitle: "Robotics Glossary for Software Engineers",
    subtitle: "Every core term from Chapters 1–10 in one place",
    prerequisites: [],
    description:
      "Searchable definitions of every core robotics concept in this guide, with software-vs-robotics disambiguation notes and chapter backlinks.",
    section: "appendix",
    ready: true,
  },
];

export function getChapter(slug: string): Chapter | undefined {
  return chapters.find((c) => c.slug === slug);
}

export function getIntroChapter(): Chapter | undefined {
  return chapters.find((c) => c.section === "intro");
}

export function getMainChapters(): Chapter[] {
  return chapters.filter((c) => !c.section);
}

export function getAppendixChapters(): Chapter[] {
  return chapters.filter((c) => c.section === "appendix");
}

export function getAppendixLabel(chapter: Chapter): string {
  const idx = getAppendixChapters().findIndex((c) => c.id === chapter.id);
  return `A${idx + 1}`;
}

export function getReadyChapters(): Chapter[] {
  return chapters.filter((c) => c.ready);
}

export function getChapterRefLabel(chapter: Chapter): string {
  if (chapter.section === "intro") return chapter.title;
  if (chapter.section === "appendix") return `Appendix ${getAppendixLabel(chapter)}`;
  const idx = getMainChapters().findIndex((c) => c.id === chapter.id);
  return idx === -1 ? chapter.title : `Chapter ${idx + 1}`;
}

export function getAdjacentChapters(slug: string): {
  prev: Chapter | undefined;
  next: Chapter | undefined;
} {
  const readyPool = chapters.filter((c) => c.ready && c.section !== "appendix");
  const idx = readyPool.findIndex((c) => c.slug === slug);
  if (idx === -1) return { prev: undefined, next: undefined };
  return {
    prev: idx > 0 ? readyPool[idx - 1] : undefined,
    next: idx < readyPool.length - 1 ? readyPool[idx + 1] : undefined,
  };
}
