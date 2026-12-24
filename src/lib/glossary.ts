export interface GlossaryEntry {
  slug: string;
  term: string;
  shortDef: string;
  definition: string;
  /** Optional contrast with everyday software usage (from the Terminology Contract). */
  csContrast?: string;
  chapterSlug: string;
}

export const glossaryEntries: GlossaryEntry[] = [
  {
    slug: "anti-windup",
    term: "Anti-windup clamping",
    shortDef: "Pausing integral accumulation when an actuator hits its physical limit.",
    definition:
      "A guard inside PID controllers that stops adding to the integral sum whenever the raw output is already saturated (at max or min thrust/torque) and the current error would push it even further into saturation.",
    chapterSlug: "pid-control",
  },
  {
    slug: "bang-bang-control",
    term: "Bang-bang control",
    shortDef: "A binary closed-loop rule that switches abruptly between full forward and full reverse.",
    definition:
      "The simplest closed-loop controller: command +u_max whenever error > deadband and −u_max whenever error < −deadband. It rejects disturbances without tuning gains, yet chatters around the setpoint whenever the plant has inertia.",
    chapterSlug: "sense-think-act",
  },
  {
    slug: "belief",
    term: "Belief distribution",
    shortDef: "A probability distribution over possible physical states of the robot.",
    definition:
      "Rather than storing position as one exact float, probabilistic estimators track a belief—represented as a Gaussian N(μ, P) in a Kalman filter or as a weighted cloud of hypotheses in a particle filter.",
    chapterSlug: "state-estimation",
  },
  {
    slug: "calibration",
    term: "Calibration",
    shortDef: "Measuring physical hardware parameters so software models match reality.",
    definition:
      "The process of measuring wheel radius, camera intrinsics, sensor-to-chassis mounting offsets (extrinsic calibration), or IMU bias so coordinate transforms and estimators agree with the physical robot.",
    csContrast:
      "In ML, calibration usually refers to aligning predicted probabilities with empirical frequencies; here it refers to measuring physical hardware geometry and sensor offsets.",
    chapterSlug: "sensors-and-noise",
  },
  {
    slug: "closed-loop-control",
    term: "Closed-loop control",
    shortDef: "Continuously measuring state, computing error, and updating commands.",
    definition:
      "Control architecture that feeds live sensor measurements back into the controller every tick Δt, allowing the robot to correct for wheel slip, motor mismatch, wind, and unmodeled bumps.",
    chapterSlug: "sense-think-act",
  },
  {
    slug: "configuration-space",
    term: "Configuration space (C-space)",
    shortDef: "The space of all robot postures where the entire robot shrinks to a single point.",
    definition:
      "A coordinate space whose axes are the robot's degrees of freedom (such as joint angles θ₁, θ₂). Every configuration where any link touches a physical obstacle becomes a forbidden C-space region, reducing motion planning to moving one point through free C-space.",
    chapterSlug: "path-planning",
  },
  {
    slug: "dead-reckoning",
    term: "Dead reckoning",
    shortDef: "Estimating position purely by integrating incremental wheel or IMU motion.",
    definition:
      "Tracking pose by summing relative velocity or acceleration measurements over time without external landmarks. Tiny constant biases integrate into unbounded linear or quadratic drift.",
    chapterSlug: "sensors-and-noise",
  },
  {
    slug: "domain-randomization",
    term: "Domain randomization",
    shortDef: "Randomizing simulator physics during RL training so policies survive real hardware.",
    definition:
      "Training a policy across wide randomized distributions of link mass, surface friction, sensor noise, and actuator delay. If real hardware lies inside that training envelope, the policy transfers without real-world fine-tuning.",
    chapterSlug: "learning-to-move",
  },
  {
    slug: "forward-kinematics",
    term: "Forward kinematics (FK)",
    shortDef: "Computing hand pose from known joint angles.",
    definition:
      "Chaining rigid-body link transforms from base to end-effector given joint angles q. Forward kinematics is deterministic and always produces one exact pose.",
    chapterSlug: "kinematics",
  },
  {
    slug: "frame",
    term: "Coordinate frame",
    shortDef: "A coordinate origin and orientation attached to the world, chassis, or sensor.",
    definition:
      "A local reference axes system (e.g., world, base, lidar, gripper). Robotics software converts points between frames by multiplying homogeneous transformation matrices along a transform tree.",
    csContrast:
      "In UI or games, 'frame' usually means a rendered animation tick or call-stack frame; in robotics it means a spatial coordinate system.",
    chapterSlug: "frames-and-transforms",
  },
  {
    slug: "friction-cone",
    term: "Coulomb friction cone",
    shortDef: "The geometric cone of contact forces that static friction can hold without slipping.",
    definition:
      "At any contact point with normal force Fn and friction coefficient μ, static friction holds as long as tangential force satisfies |Ft| ≤ μ·Fn. Geometrically, valid contact forces lie inside a cone of half-angle arctan(μ).",
    chapterSlug: "dynamics-and-contact",
  },
  {
    slug: "gimbal-lock",
    term: "Gimbal lock",
    shortDef: "Loss of a rotational degree of freedom when two Euler axes align.",
    definition:
      "In Z–Y–X Euler angles, pitching to ±90° aligns the inner roll axis onto the outer world-Z yaw axis so both sliders spin the body around the same line. Quaternions and rotation matrices avoid this singularity.",
    chapterSlug: "frames-and-transforms",
  },
  {
    slug: "gravity-compensation",
    term: "Gravity compensation",
    shortDef: "Adding feedforward torque +g(q) to cancel an arm's own weight upfront.",
    definition:
      "Using the robot's kinematic and mass model to compute exact gravitational torques at every joint and adding them directly to motor commands, eliminating steady-state payload sag.",
    chapterSlug: "dynamics-and-contact",
  },
  {
    slug: "homogeneous-transform",
    term: "Homogeneous transformation matrix",
    shortDef: "A 3×3 (SE(2)) or 4×4 (SE(3)) matrix packing rotation and translation together.",
    definition:
      "A single matrix representation allowing arbitrary sequences of rotations and translations to be chained via non-commutative matrix multiplication and inverted in closed form.",
    chapterSlug: "frames-and-transforms",
  },
  {
    slug: "inverse-kinematics",
    term: "Inverse kinematics (IK)",
    shortDef: "Finding joint angles that place a robot's hand at a desired target pose.",
    definition:
      "The reverse of forward kinematics. Depending on the target and arm geometry, IK may have zero solutions (unreachable), multiple discrete solutions (elbow-up/down), or infinitely many solutions (redundancy).",
    chapterSlug: "kinematics",
  },
  {
    slug: "jacobian",
    term: "Jacobian matrix",
    shortDef: "The local linear map from joint velocities to end-effector velocity.",
    definition:
      "The matrix of partial derivatives J(q) = ∂x/∂q relating small joint motions to hand motion (ẋ = J q̇). Used in iterative IK (damped least squares) and singularity analysis.",
    chapterSlug: "kinematics",
  },
  {
    slug: "kalman-filter",
    term: "Kalman filter",
    shortDef: "Optimal Gaussian predict–update estimator fusing motion and noisy sensors.",
    definition:
      "A recursive Bayesian filter for linear-Gaussian systems that widens variance during motion prediction and computes the exact Kalman gain K = P/(P + R) during measurement updates to shrink posterior variance below both sources.",
    chapterSlug: "state-estimation",
  },
  {
    slug: "latency",
    term: "Latency",
    shortDef: "Total delay from physical motion to actuator torque response.",
    definition:
      "Combined sensor acquisition, serialization, compute, and motor delay inside a feedback loop. Latency injects phase lag that erodes phase margin and destabilizes responsive controllers.",
    csContrast:
      "Unlike network round-trip latency where 120 ms feels fast to a human user, 120 ms inside a physical feedback loop can trigger violent oscillation.",
    chapterSlug: "pid-control",
  },
  {
    slug: "loop",
    term: "Control loop",
    shortDef: "A timed sense–think–act cycle running at fixed sample interval Δt.",
    definition:
      "The periodic execution heartbeat of a robot (typically 50–1000 Hz): sample sensors, estimate state, compute actuator commands, and hold output until the next tick.",
    csContrast:
      "Unlike a software for/while loop over memory, physical dynamics evolve continuously between ticks, making loop frequency a stability parameter.",
    chapterSlug: "sense-think-act",
  },
  {
    slug: "loop-closure",
    term: "Loop closure",
    shortDef: "Recognizing a previously visited place in SLAM to snap accumulated drift straight.",
    definition:
      "Adding a constraint edge between the current pose and an earlier node in a SLAM pose graph when a landmark is revisited, redistributing odometry error retroactively across the entire map.",
    chapterSlug: "mapping-and-slam",
  },
  {
    slug: "model",
    term: "Motion & observation models",
    shortDef: "Mathematical equations predicting how a robot moves or how a sensor reads the world.",
    definition:
      "A motion model predicts the next state from commands and current state; an observation model gives the likelihood P(z | x) of seeing sensor measurement z from state x.",
    csContrast:
      "In web apps or ML, 'model' means a database schema or trained weights; in classical robotics it usually means physics or probabilistic sensor equations.",
    chapterSlug: "sensors-and-noise",
  },
  {
    slug: "occupancy-grid",
    term: "Occupancy grid",
    shortDef: "A discretized map storing each cell's probability (or log-odds) of being occupied.",
    definition:
      "A 2D or 3D grid updated via ray casting in log-odds form: rays passing through cells subtract L_free and ray endpoints add L_occ.",
    chapterSlug: "mapping-and-slam",
  },
  {
    slug: "open-loop-control",
    term: "Open-loop control",
    shortDef: "Running timed actuator commands without measuring the physical outcome.",
    definition:
      "Executing a pre-planned script (such as driving forward for 3.5 seconds) without sensor feedback. Any unmodeled slip, bias, or disturbance integrates unchecked into growing error.",
    chapterSlug: "sense-think-act",
  },
  {
    slug: "particle-filter",
    term: "Particle filter (Monte Carlo localization)",
    shortDef: "Representing a multi-modal belief with hundreds of weighted pose hypotheses.",
    definition:
      "A non-parametric Bayesian filter that moves candidate poses by noisy odometry, weights them by sensor likelihood, and resamples so surviving clusters converge onto the true pose—even in symmetric environments.",
    chapterSlug: "state-estimation",
  },
  {
    slug: "pid-controller",
    term: "PID controller",
    shortDef: "Feedback combining Proportional (present), Integral (past), and Derivative (velocity) terms.",
    definition:
      "Computes actuator output u(t) = Kp e(t) + Ki ∫e dt − Kd ẏ(t). P pulls toward the target, D damps inertia-driven overshoot, and I cancels persistent bias such as gravity or constant wind.",
    chapterSlug: "pid-control",
  },
  {
    slug: "policy",
    term: "Policy",
    shortDef: "A function mapping observations or estimated state directly to actuator commands.",
    definition:
      "Denoted π(a | o) in reinforcement learning and embodied AI—often a neural network trained in simulation or via imitation learning that outputs joint targets or velocities.",
    csContrast:
      "Unlike IAM access-control or retry policies in backend software, a robotics policy is a continuous control mapping from sensors to actions.",
    chapterSlug: "learning-to-move",
  },
  {
    slug: "reward-hacking",
    term: "Reward hacking",
    shortDef: "An RL policy exploiting unintended loopholes in a written reward function.",
    definition:
      "When an optimizer maximizes the literal scalar reward formula without achieving the engineer's real intent—for example freezing in place to farm survival bonuses or lunging into a high-speed faceplant.",
    chapterSlug: "learning-to-move",
  },
  {
    slug: "rrt-star",
    term: "RRT* (Rapidly-exploring Random Tree*)",
    shortDef: "A sampling-based motion planner that grows and rewires a tree in continuous C-space.",
    definition:
      "Avoids building exponential grids in high-DOF spaces by sampling random configurations, extending collision-free branches, and rewiring nearby nodes whenever shorter paths emerge.",
    chapterSlug: "path-planning",
  },
  {
    slug: "singularity",
    term: "Kinematic singularity",
    shortDef: "An arm posture where the Jacobian loses rank and one motion direction locks up.",
    definition:
      "Occurs when links fully extend or fold back onto the base so the hand cannot instantaneously move radially. Naive inverse kinematics explodes joint velocities near singularities.",
    chapterSlug: "kinematics",
  },
  {
    slug: "state",
    term: "State",
    shortDef: "The minimal vector of physical quantities needed to predict future motion.",
    definition:
      "For a 2D rover, pose (x, y, θ); for a dynamic cart-pole, position, velocity, pole angle, and angular rate (x, ẋ, θ, θ̇). Unlike in-memory app variables, physical state evolves continuously and is never observed without noise.",
    csContrast:
      "In software, state refers to arbitrary in-memory application variables; in robotics it specifically means the physical coordinates and velocities governing dynamics.",
    chapterSlug: "sense-think-act",
  },
];
