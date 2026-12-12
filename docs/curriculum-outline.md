# Robotics Explained: Curriculum Outline and Architectural Plan

## 1. Purpose, Audience, and Scope

### 1.1 Target Readership

This curriculum is designed for computer science students, software engineers, and systems programmers who write code comfortably but have little or no hands-on experience with physical hardware, control theory, kinematics, or noisy sensor systems. Readers are assumed to understand loops, functions, graphs, basic probability, and introductory vectors or matrices. No background in mechanical engineering, electrical circuits, differential equations, or ROS 2 is assumed.

### 1.2 Pedagogical Gap

Existing robotics learning materials tend to split into two extremes. University textbooks introduce rigid-body dynamics, screw theory, and state-space proofs long before a learner sees a system move. Conversely, maker guides and middleware tutorials stall on wiring harnesses, microcontroller toolchains, driver conflicts, and ROS 2 package installation before the reader builds an intuition for why physical control is hard.

Software engineers need a middle path. They already carry strong mental models from deterministic software (pure functions, exact state, discrete events, and unit-tested APIs), and those exact habits create predictable blind spots when code drives motors in continuous time. This curriculum uses interactive browser playgrounds to expose each breakdown directly, then introduces the mathematical and algorithmic tools that robotics uses to handle it.

### 1.3 Editorial and Widget Principles

Every chapter follows four rules:

1. **Start from a software assumption that breaks in physics.** Rather than teaching kinematics or filtering as isolated math, each chapter begins with a concrete task a developer expects to solve with straightforward code, then lets the reader watch that naive solution fail.
2. **Playgrounds over passive animations.** Every widget requires active manipulation (adjusting gains, dragging obstacles, injecting sensor noise, or breaking constraints) so the reader discovers failure modes by experiment rather than reading assertions about them.
3. **One technical term per concept.** Concepts keep a single registered name across prose, widget labels, and companion notebooks. Necessary mathematical notation appears only after the reader has felt the physical problem it describes.
4. **Explicit simulation boundaries.** Every chapter states what its simplified browser model omits relative to physical hardware.

### 1.4 Scope Boundaries and Nonclaims

Browser simulations can teach algorithmic structure, qualitative stability boundaries, geometric intuition, and estimation trade-offs. They cannot teach electrical safety, power distribution, actuator sizing, mechanical tolerances, real-time operating system scheduling, or hardware-in-the-loop debugging. Readers who finish this curriculum will understand how core robotics algorithms work and why they fail; building and fielding physical robots still requires dedicated hardware practice and safety verification.

---

## 2. Terminology Contract (CS-to-Robotics Disambiguation)

Several common software words carry narrower or different technical meanings in robotics. Chapters adopt the definitions below at first use and avoid rotating synonyms.

| Term | Common Software Sense | Locked Robotics Sense in This Curriculum | First Introduced |
|---|---|---|---|
| **State** | In-memory application variables | The minimal vector of physical quantities (such as position, angle, and velocity) needed to predict future motion | Chapter 1 |
| **Loop** | A `for` or `while` iteration over data | A timed sense–think–act control cycle running at a fixed sample interval $\Delta t$ | Chapter 1 |
| **Frame** | A rendered animation tick or stack frame | A coordinate origin and orientation attached to the world, a robot body, or a sensor | Chapter 3 |
| **Latency** | Network round-trip delay | Total delay from physical measurement to actuator torque output, which destabilizes feedback loops | Chapter 2 |
| **Model** | A database schema or ML checkpoint | A mathematical description of how a robot moves (motion model) or how a sensor measures the world (observation model) | Chapter 5 |
| **Calibration** | Adjusting probability confidence scores | Measuring physical parameters (such as wheel radius, camera intrinsics, or IMU bias) so software matches hardware | Chapter 5 |
| **Policy** | Access-control or retry rules | A function mapping observations or estimated state directly to actuator commands | Chapter 10 |

---

## 3. Architectural Decision: Lean Fresh Scaffold

Rather than forking an existing AI tutorial codebase (which carries AI-specific widgets, dataset sync scripts, and editorial tooling designed for language models), this project uses a **lean fresh scaffold** built specifically for real-time physical simulations.

### 3.1 Core Technical Stack

- **Application framework**: Next.js (App Router), React, TypeScript, Tailwind CSS with `@tailwindcss/typography`.
- **Content pipeline**: `@next/mdx` with `remark-math`, `rehype-katex` (equation rendering), and `rehype-pretty-code` (syntax highlighting).
- **Curriculum manifest**: A single typed source of truth (`src/lib/curriculum.ts`) holding chapter slugs, titles, prerequisites, descriptions, and a `ready` publication flag.
- **Per-chapter route layout**: Each chapter lives in `src/app/(tutorial)/{slug}/` with `page.tsx`, `content.mdx`, and `widgets.tsx` (dynamically imported client components with `ssr: false`).
- **Simulation engine separation**: Pure, framework-free TypeScript modules live in `src/lib/sim/{topic}.ts` and are unit-tested with Vitest. React widgets in `src/components/widgets/{slug}/` remain thin rendering and control layers driven by a shared fixed-timestep `useSimulationLoop` hook.
- **Rendering strategy**: 2D SVG and HTML5 Canvas handle most chapters for fast load times, crisp geometric overlays, and reliable mobile touch input. Three.js (`@react-three/fiber`) is deferred to chapters where 3D geometry is strictly required (such as 3D orientation and gimbal lock).
- **Companion code**: Optional Python notebooks in `notebooks/` (NumPy, Matplotlib, and later MuJoCo/Gymnasium) linked to Google Colab so readers can run code without local ROS 2 setup.

### 3.2 Shared Widget Chrome

Every playground mounts inside a single `<WidgetContainer>` component that provides a title, a short "Try this" experiment prompt, a simulation play/pause/reset bar where relevant, and responsive controls (`SliderControl`, `ToggleControl`, `SelectControl`). Widgets hold local React state (`useState` / `useRef`) with no global state store.

---

## 4. Curriculum Sequence

Chapters build sequentially from a single motor loop to learned physical policies. Chapters 1–3 carry detailed engineering specifications because they form the initial implementation milestone; Chapters 4–10 define the full roadmap.

### Chapter 0: Introduction — How to Use This Guide

- **Prerequisites**: None.
- **Status**: Planned (Phase 1).
- **Reader function**: Orient CS developers to the curriculum's assumptions, interactive format, and terminology contract. Explain why every widget is designed to be broken, and preview the sense–think–act arc without requiring prior math.
- **Widgets**: None (or a single lightweight preview toggle showing a clean software command versus a noisy physical trajectory).

---

### Chapter 1: Sense, Think, Act — Why Open-Loop Code Fails

- **Prerequisites**: None.
- **Status**: Planned (Phase 1 — initial release target).
- **CS assumption that breaks**: Calling `moveForward(2.0)` executes accurately and terminates at `x = 2.0`, like mutating a variable.
- **Core concept**: Physical environments continuously perturb motion through friction changes, wheel slip, motor mismatch, and unmodeled bumps. Executing timed commands without measuring the outcome (**open-loop control**) accumulates error immediately. Closing the loop (measuring state, computing error, and updating commands at a fixed interval $\Delta t$) turns fragile scripts into self-correcting systems.
- **Counterintuitive failure ("Wait, what?")**: Two identical motors given the exact same voltage curve veer off a straight line within two seconds because tiny wheel-radius or surface-friction asymmetries integrate into growing heading error. Even a crude binary sensor rule ("steer left if right of the line") beats carefully timed open-loop commands.
- **Concepts woven in**: Continuous time versus discrete ticks ($\Delta t$), plant versus controller, state vector $(x, y, \theta)$, open-loop versus closed-loop control, bang-bang control, and steady-state chattering.
- **Interactive playgrounds**:
  1. `OpenLoopRover` (`src/lib/sim/rover.ts`): Set motor commands and durations to park a 2D rover on a target pad. Works cleanly in "Ideal Mode"; toggle "Real Floor" (wheel slip, slight motor bias, wind gust) and watch the exact same script miss badly.
  2. `BangBangChatter` (`src/lib/sim/bangBang.ts`): Replace the timed script with a closed-loop rule (`if error > 0: full forward; else: full reverse`). The rover now reaches the target despite disturbances, but chatters around the setpoint when sample interval $\Delta t$ or inertia increases.
  3. `LoopRateExplorer` (`src/lib/sim/loopRate.ts`): Vary the control loop frequency from 100 Hz down to 2 Hz while a robot follows a curved track. Observe how a slow software loop turns a stable controller into a crash.
- **Simulation-to-hardware boundary**: The 2D rover uses simplified kinematic/point-mass dynamics with synthetic slip. Real drivetrains also exhibit static friction deadbands, battery voltage sag, and motor backlash.

---

### Chapter 2: Feedback and PID Control

- **Prerequisites**: Chapter 1.
- **Status**: Planned (Phase 2).
- **CS assumption that breaks**: Pushing harder in the direction of the error reaches the target faster and stops cleanly.
- **Core concept**: Physical systems have inertia and delay. A proportional controller ($P$) pushes harder when farther away, which accelerates past the target and causes oscillation. Adding a derivative term ($D$) acts like virtual damping that resists fast velocity; adding an integral term ($I$) removes persistent bias such as gravity or a constant crosswind.
- **Counterintuitive failure ("Wait, what?")**: Increasing proportional gain makes a hovering quadrotor or robotic joint *less* stable, not more accurate. Integral control removes steady-state sag under gravity, yet introduces **integrator windup**: if the motor saturates against a physical limit, accumulated error flings the robot wildly past the goal once freed. Introducing 80 ms of sensor latency destabilizes gains that looked completely tuned.
- **Concepts woven in**: Setpoint and error $e(t)$, proportional/integral/derivative terms ($K_p, K_i, K_d$), damping ratio, overshoot, settling time, actuator saturation, integrator windup, and phase lag from latency.
- **Interactive playgrounds**:
  1. `HoverDronePID` (`src/lib/sim/pidDrone.ts`): Stabilize a 1D vertical drone under gravity and sudden wind gusts using $K_p$, $K_i$, and $K_d$ sliders alongside a live error-versus-time plot. Includes challenge targets (hit altitude within 2 seconds with under 10% overshoot).
  2. `WindupTrap` (`src/lib/sim/pidDrone.ts`): Clamp motor thrust to a realistic maximum and temporarily pin the drone below the setpoint. Watch the integral term balloon and launch the drone into the ceiling; toggle anti-windup clamping to compare.
  3. `LatencyBreaker` (`src/lib/sim/pidDrone.ts`): Take a cleanly tuned PID controller and slide a sensor-delay buffer from 0 ms to 150 ms. Feel why real-time determinism matters in control loops.
- **Simulation-to-hardware boundary**: Real derivative terms amplify high-frequency encoder or IMU noise, requiring low-pass filtering. Physical actuators also face thermal limits and structural resonance omitted from a rigid 1D model.

---

### Chapter 3: Coordinate Frames and Transforms

- **Prerequisites**: Chapter 1.
- **Status**: Planned (Phase 2).
- **CS assumption that breaks**: Positions are global `(x, y)` coordinates, and applying two geometric operations in either order produces the same destination.
- **Core concept**: Robotics software operates across multiple coordinate frames simultaneously: the world map, the chassis, a tilted camera, and a gripper tip. Converting a detected object from camera pixels into gripper coordinates requires chaining rigid-body transforms (homogeneous transformation matrices $T \in SE(2)$ and $SE(3)$).
- **Counterintuitive failure ("Wait, what?")**: Translating forward by 2 meters and rotating 90 degrees left lands in a completely different spot than rotating 90 degrees left and translating forward by 2 meters. Matrix multiplication is non-commutative, and multiplying in the wrong order is one of the most common bugs in robotics codebases.
- **Concepts woven in**: Local versus world frames, 2D rotation matrices, homogeneous coordinates, transform trees (the conceptual foundation behind ROS TF), inverse transforms, and why Euler angles suffer from gimbal lock in 3D (motivating quaternions).
- **Interactive playgrounds**:
  1. `TransformOrderLab` (`src/lib/sim/transforms.ts`): Drag and reorder transform cards (`Translate`, `Rotate`) applied to a 2D rover. Watch the final pose jump across the plane and inspect the live $3\times 3$ homogeneous matrix product.
  2. `SensorToWorldMapper` (`src/lib/sim/transforms.ts`): A rover carries an off-center, angled LiDAR sensor. Tap a point in sensor coordinates and trace the frame chain (`world → base → lidar`) that places the obstacle accurately on the global map.
  3. `GimbalLockPreview` (`src/lib/sim/orientation3d.ts`, lightweight 3D Canvas/Three.js): Pitch an aircraft/camera gimbal to $90^\circ$ and watch two rotation axes align, collapsing a degree of freedom.
- **Simulation-to-hardware boundary**: Real transform trees require exact physical measurement (extrinsic calibration) and time synchronization; a 20 ms clock offset between a spinning camera and chassis odometry smears obstacle positions during fast turns.

---

### Chapter 4: Forward and Inverse Kinematics

- **Prerequisites**: Chapter 3.
- **Status**: Planned (Phase 3).
- **CS assumption that breaks**: If a function `angles -> handPosition` is clean and deterministic, inverting it should be equally straightforward.
- **Core concept**: **Forward kinematics (FK)** chains joint transforms from base to end-effector and always yields one exact pose. **Inverse kinematics (IK)** solves the reverse problem (finding joint angles that place the hand at a target) and exposes three hard realities: unreachable workspaces, multiple valid solutions ("elbow-up" versus "elbow-down"), and **singularities** where joint velocities explode.
- **Counterintuitive failure ("Wait, what?")**: Dragging a target smoothly across the center of a 2-link arm forces the shoulder joint to whip $180^\circ$ almost instantaneously. Adding a third link solves some reachability issues while creating infinitely many valid postures (redundancy).
- **Concepts woven in**: Degrees of freedom (DOF), workspace boundary, analytical versus numerical IK, the Jacobian matrix as local linear sensitivity, singularities, and damped least squares.
- **Interactive playgrounds**:
  1. `ForwardArmBuilder` (`src/lib/sim/kinematics.ts`): Slide joint angles $\theta_1, \theta_2, \theta_3$ and trace the reachable workspace envelope.
  2. `InverseKinematicsTug` (`src/lib/sim/kinematics.ts`): Drag a target point in 2D. Toggle between analytical elbow-up/down solutions and iterative Jacobian IK; drag through the origin or outer boundary to trigger singularities and watch joint velocities spike.
  3. `RedundantArmReach` (`src/lib/sim/kinematics.ts`): Use a 4-link arm to reach a target while avoiding a circular obstacle, illustrating null-space motion (moving the elbow without moving the hand).
- **Simulation-to-hardware boundary**: Pure kinematics ignores link mass, torque limits, joint angle stops, and self-collision between physical brackets.

---

### Chapter 5: Sensors, Noise, and Dead Reckoning

- **Prerequisites**: Chapters 1 and 3.
- **Status**: Planned (Phase 3).
- **CS assumption that breaks**: Sensor readings are noisy numbers you can clean up with a moving average.
- **Core concept**: Physical sensors fail in structured ways. Wheel encoders and inertial measurement units (IMUs) measure *rates of change* (velocity or acceleration); integrating tiny constant biases over time causes quadratic position drift (**dead reckoning**). External sensors like GPS or beacons do not drift over time, yet suffer from jitter, dropouts, and multipath outliers.
- **Counterintuitive failure ("Wait, what?")**: Integrating a realistic MEMS accelerometer with a $0.05\,\text{m/s}^2$ bias makes a completely stationary robot believe it has traveled over 90 meters in one minute.
- **Concepts woven in**: Gaussian noise versus systematic bias, random walk, dead reckoning, sensor models $P(z \mid x)$, and why smoothing introduces lag.
- **Interactive playgrounds**:
  1. `DeadReckoningDrift` (`src/lib/sim/odometry.ts`): Drive a rover around a closed square loop while tuning wheel-slip noise and IMU bias. Compare true trajectory against integrated odometry.
  2. `NoiseVsBiasLab` (`src/lib/sim/sensors.ts`): Compare a noisy-but-unbiased position beacon against a smooth-but-drifting encoder, and test why a naive moving average lags behind sudden turns.
- **Simulation-to-hardware boundary**: Browser noise models typically sample independent Gaussian distributions; real sensors experience temperature-dependent bias drift, vibration coupling, and correlated environmental interference (such as magnetic distortion near steel).

---

### Chapter 6: State Estimation — Kalman and Particle Filters

- **Prerequisites**: Chapter 5.
- **Status**: Planned (Phase 3).
- **CS assumption that breaks**: A robot's position is a single `(x, y)` tuple rather than a probability distribution.
- **Core concept**: Because no sensor is exact, a robot maintains a **belief** over possible states and updates it in a two-step cycle: **predict** forward using the motion model (which spreads uncertainty out), then **update** using a sensor reading (which shrinks uncertainty back down). When motion and sensors are linear with Gaussian noise, the **Kalman filter** computes the exact optimal fusion weight (Kalman gain). When uncertainty is multi-modal or non-linear, a **particle filter** represents the belief with hundreds of weighted hypotheses.
- **Counterintuitive failure ("Wait, what?")**: Fusing *two* inaccurate sensors produces an estimate tighter than either sensor alone. In a symmetric hallway, a robot with a perfect rangefinder still cannot tell which door it stands beside until it moves and breaks the symmetry.
- **Concepts woven in**: Belief distributions, predict–update recursion, covariance ellipses, Kalman gain, non-linearity (EKF intuition), and Monte Carlo localization (particle filters and resampling).
- **Interactive playgrounds**:
  1. `KalmanFusionSandbox` (`src/lib/sim/kalman.ts`): Track a moving 1D cart with noisy odometry and intermittent noisy beacons. Watch the Gaussian bell curve widen during motion and snap narrow on each measurement.
  2. `HallwayParticleFilter` (`src/lib/sim/particleFilter.ts`): Localize a "kidnapped robot" placed at an unknown spot in a 2D corridor with repeating doors. Drive left or right and watch multi-modal particle clusters collapse onto the true pose.
- **Simulation-to-hardware boundary**: Particle filters can suffer from particle deprivation if the robot is abruptly moved without re-injection, and Kalman filters diverge when real outliers violate Gaussian assumptions.

---

### Chapter 7: Mapping and SLAM

- **Prerequisites**: Chapters 3 and 6.
- **Status**: Planned (Phase 4).
- **CS assumption that breaks**: Mapping a room is just appending LiDAR scan points into an array.
- **Core concept**: **Simultaneous Localization and Mapping (SLAM)** confronts a circular dependency: you need a map to localize without drift, yet you need an accurate pose to assemble a clean map. Occupancy grids turn raw laser hits and free-space rays into probabilistic maps; **loop closure** recognizes a previously visited place and redistributes accumulated drift backward across the entire trajectory graph.
- **Counterintuitive failure ("Wait, what?")**: Plotting raw LiDAR scans using odometry alone turns a clean rectangular room into blurred, doubled walls within one lap. Adding a single recognized landmark at the end of the lap snaps the whole corridor straight.
- **Concepts woven in**: Ray casting, log-odds occupancy grids, scan matching, pose graphs, and loop closure.
- **Interactive playgrounds**:
  1. `OccupancyGridPainter` (`src/lib/sim/occupancyGrid.ts`): Drive a 2D LiDAR rover through an unknown room and watch cells shift from unknown gray to free white or occupied black via log-odds updates.
  2. `LoopClosureSnap` (`src/lib/sim/poseGraph.ts`): Complete a circuit with drifting odometry so the map splits into double walls; trigger loop-closure optimization and watch the pose graph relax into a consistent map.
- **Simulation-to-hardware boundary**: Dynamic obstacles (walking people, rolling chairs), glass walls that transmit laser beams, and false-positive loop closures in repetitive buildings break basic static SLAM pipelines.

---

### Chapter 8: Path Planning and Configuration Space

- **Prerequisites**: Chapters 4 and 7.
- **Status**: Planned (Phase 4).
- **CS assumption that breaks**: Running A* on a 2D pixel grid solves robot navigation and arm motion.
- **Core concept**: Physical robots occupy volume and obey joint limits. Inflating obstacles by the robot's footprint, or mapping physical obstacles into a robot arm's joint-angle space, creates **Configuration Space (C-space)**, where the entire robot shrinks to a single point. Grid search ($A^*$, Dijkstra) works well in low-dimensional C-spaces, while sampling-based planners (**RRT / RRT***) scale to higher dimensions where grid cells grow exponentially.
- **Counterintuitive failure ("Wait, what?")**: A single simple square obstacle placed near a 2-link arm transforms into a strange, curved barrier wrapped across a torus in $(\theta_1, \theta_2)$ joint space.
- **Concepts woven in**: Configuration space, obstacle inflation, Dijkstra versus $A^*$ heuristics, Voronoi/grid curse of dimensionality, RRT and RRT*, and path smoothing.
- **Interactive playgrounds**:
  1. `CSpaceMirror` (`src/lib/sim/cspace.ts`): Side-by-side workspace (2-link arm + draggable obstacles) and joint space ($\theta_1 \times \theta_2$). Drag an obstacle and watch its C-space shadow deform; click a path in C-space to animate the collision-free arm motion.
  2. `GridVsRRT` (`src/lib/sim/planners.ts`): Paint mazes and narrow passages, then race Dijkstra, A*, and RRT* while inspecting expanded nodes and path length.
- **Simulation-to-hardware boundary**: Geometric paths ignore velocity limits, turning radii (non-holonomic constraints like parallel parking), and dynamic replanning when unexpected obstacles appear.

---

### Chapter 9: Dynamics, Friction, and Contact

- **Prerequisites**: Chapters 2 and 4.
- **Status**: Planned (Phase 4).
- **CS assumption that breaks**: Once you compute a smooth trajectory, motors simply follow it.
- **Core concept**: Kinematics describes *geometry*; **dynamics** accounts for mass, inertia, gravity, and motor torque ($\tau = M(q)\ddot{q} + C(q,\dot{q})\dot{q} + g(q)$). Contact introduces discontinuous forces and stick–slip friction, which explains why manipulating soft or slippery objects remains harder than mastering board games (Moravec's paradox).
- **Counterintuitive failure ("Wait, what?")**: Lifting a heavy payload stretches a kinematic arm downward unless the controller adds gravity compensation, and squeezing a block too weakly drops it while squeezing slightly off-center spins it out of the gripper.
- **Concepts woven in**: Torque versus velocity, inertia, gravity compensation, Coulomb friction cones, force control versus position control, and compliance.
- **Interactive playgrounds**:
  1. `TorqueAndGravityArm` (`src/lib/sim/armDynamics.ts`): Drive a heavy 2-link arm with realistic torque limits. Compare pure PID position control against PID plus gravity compensation as payload mass increases.
  2. `FrictionConeGrasp` (`src/lib/sim/contact.ts`): Adjust gripper squeeze force, surface friction coefficient $\mu$, and contact offset relative to the center of mass to see when a block lifts cleanly, slips, or rotates.
- **Simulation-to-hardware boundary**: Rigid-body contact engines approximate microscale deformation and soft object physics; real manipulation relies heavily on tactile feedback and compliant mechanisms.

---

### Chapter 10: Learning to Move — Reinforcement Learning and Sim-to-Real

- **Prerequisites**: Chapters 2, 5, and 9.
- **Status**: Planned (Phase 5).
- **CS assumption that breaks**: If a learned policy scores 100% in simulation, deploying the weights to a robot finishes the job.
- **Core concept**: When writing hand-tuned controllers for walking or dexterous manipulation becomes intractable, reinforcement learning (RL) optimizes a policy directly from reward signals in fast parallel simulators. Because no simulator matches physical reality exactly, policies overfit simulator quirks unless trained with **domain randomization** (varying mass, friction, latency, and sensor noise across episodes). The chapter closes by connecting classical control stacks to modern Vision–Language–Action (VLA) policies.
- **Counterintuitive failure ("Wait, what?")**: A policy trained to balance or walk in a crisp nominal simulator collapses immediately when floor friction shifts by 15% or actuator delay increases by 20 ms, yet training inside a *messier*, randomized simulator produces a policy that survives the shift.
- **Concepts woven in**: Reward shaping and reward hacking, policy optimization intuition, sim-to-real gap, domain randomization, imitation learning, and where classical control still outperforms end-to-end learning.
- **Interactive playgrounds**:
  1. `SimToRealGapLab` (`src/lib/sim/simToReal.ts`): Test a pre-trained controller on a simulated cart-pole or 2D hopper, then perturb mass, friction, and latency to represent "real hardware." Compare a policy trained in a fixed simulator against one trained with domain randomization.
  2. `RewardHackingDemo` (`src/lib/sim/rewardHacking.ts`): Adjust reward weights for a 2D walker (forward speed, upright posture, energy penalty) and watch poorly shaped rewards yield absurd behaviors such as falling forward rapidly to collect velocity points.
- **Simulation-to-hardware boundary**: Real RL deployment requires safety cages, hardware recovery routines, and careful observation-space alignment so physical sensors match simulated inputs.

---

### Planned Appendices (Added in Phase 5)

- **Appendix A: Python & Simulation Setup** — Running companion NumPy/Matplotlib and MuJoCo notebooks in Google Colab.
- **Appendix B: Robotics Glossary** — Centralized definitions of every registered term, with backlinks to introducing chapters and inline `<G>` popovers.

---

## 5. Phased Implementation Plan

To avoid building editorial tooling before validating the core learning experience, implementation proceeds in five bounded phases.

| Phase | Deliverables | Verification Gate |
|---|---|---|
| **Phase 1: Core Engine + Chapter 1** | Lean Next.js + MDX + KaTeX scaffold, `curriculum.ts`, layout (`SiteHeader`, `SideNav`, `ChapterNav`), `<WidgetContainer>`, `useSimulationLoop`, Vitest setup, Chapter 0, and Chapter 1 (`OpenLoopRover`, `BangBangChatter`, `LoopRateExplorer`). Deploy to Vercel. | `pnpm lint`, `pnpm test` (Vitest unit tests on `src/lib/sim/`), `pnpm build`, manual desktop and mobile (`390×844`) check. |
| **Phase 2: Control & Geometry (Ch. 2–3)** | PID simulation suite (`HoverDronePID`, `WindupTrap`, `LatencyBreaker`) and transform widgets (`TransformOrderLab`, `SensorToWorldMapper`, `GimbalLockPreview`). | Unit tests for numerical integrators and matrix transforms; verify consistent terminology across Chapters 1–3. |
| **Phase 3: Kinematics & Estimation (Ch. 4–6)** | FK/IK Jacobian solver, odometry drift model, 1D Kalman filter, and 2D hallway particle filter widgets. | Numerical accuracy tests (FK/IK round-trip error, filter covariance stability); mobile touch-drag usability check. |
| **Phase 4: Mapping, Planning & Contact (Ch. 7–9)** | Occupancy grid, pose-graph loop closure, C-space mirror, A*/RRT* comparison, arm dynamics, and friction cone playgrounds. | Performance check (60 fps target on mid-range devices) and clear simulation-to-hardware boundary notes per chapter. |
| **Phase 5: Learning + Educator Polish (Ch. 10 & Tooling)** | Chapter 10 (sim-to-real transfer and reward hacking), chapter quizzes backed by `localStorage`, automatic `<G>` glossary popovers with a `/glossary` index, companion Colab notebooks, and automated Playwright checks for mobile viewports. | Full E2E Playwright pass across all chapters at desktop and `390×844`; notebook execution script green. |

---

## 6. Chapter Authoring Workflow

Every chapter follows the same sequence so prose stays anchored to working experiments:

1. **Specify the pure simulation engine** in `src/lib/sim/{topic}.ts` and write Vitest tests verifying physical invariants (such as conservation checks, transform inverses, or filter convergence).
2. **Build and play-test the widgets** in `src/components/widgets/{slug}/` until the intended failure mode is unmistakable within 10 seconds of interaction.
3. **Draft `content.mdx` around the widgets**, introducing each concept at the moment the reader needs it to explain what just happened on screen, and closing with explicit simulation-to-hardware limits.
4. **Verify terminology and mobile legibility**, then flip `ready: true` in `src/lib/curriculum.ts`.
