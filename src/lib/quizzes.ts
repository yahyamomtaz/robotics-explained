import type { QuizQuestion } from "@/components/quiz/Quiz";

export const chapterQuizzes: Record<string, QuizQuestion[]> = {
  "sense-think-act": [
    {
      id: "sta-1",
      prompt:
        "Why does commanding two identical DC motors at the same voltage for 3.5 seconds fail to drive straight on a real floor?",
      choices: [
        "Floating-point rounding error in the timer loop",
        "Tiny motor-speed and friction asymmetries integrate continuously into heading error",
        "DC motors cannot turn at constant velocity",
        "The floor bump reverses the motor polarity",
      ],
      correctIndex: 1,
      explanation:
        "Even a 3–5% wheel-speed mismatch creates a nonzero angular rate ω = (vR − vL)/L. Without feedback, that yaw rate integrates over time into a large lateral miss.",
    },
    {
      id: "sta-2",
      prompt:
        "In a bang-bang controller driving a cart with inertia, what happens when you add a deadband around the target?",
      choices: [
        "Both chattering and steady-state error drop to zero",
        "Chattering stops inside the band, at the cost of allowing steady-state error up to the deadband radius",
        "The cart accelerates faster past the target",
        "The controller becomes open-loop",
      ],
      correctIndex: 1,
      explanation:
        "A deadband turns the actuator off once |error| ≤ deadband, eliminating endless switching while leaving the cart anywhere inside that tolerance band—especially under wind or slope disturbances.",
    },
    {
      id: "sta-3",
      prompt:
        "Why can dropping a robot's control loop from 50 Hz to 2 Hz crash the exact same steering controller?",
      choices: [
        "The robot moves faster at 2 Hz",
        "Sensors lose resolution at lower frequencies",
        "Between ticks the robot holds an outdated steering command (zero-order hold) while physical motion continues",
        "2 Hz overflows the motor current limit",
      ],
      correctIndex: 2,
      explanation:
        "Physical dynamics evolve continuously. At 2 Hz (Δt = 500 ms), each steering command stays frozen for half a second—long enough for an initially helpful correction to aim the robot straight into the corridor wall.",
    },
  ],

  "pid-control": [
    {
      id: "pid-1",
      prompt:
        "Why does a hovering drone with only Proportional + Derivative (P + D) control settle below its target altitude?",
      choices: [
        "Derivative control always pulls downward",
        "At zero error and zero velocity both P and D output zero, so the drone must sag to keep enough P error to cancel gravity",
        "Proportional gain cannot exceed 9.81",
        "Drag stops the drone before reaching 3.0 m",
      ],
      correctIndex: 1,
      explanation:
        "Canceling mg = 9.81 N requires nonzero steady-state thrust. Without an integral (I) term, the only way to keep thrust nonzero at rest is to leave a persistent position error e = mg / Kp.",
    },
    {
      id: "pid-2",
      prompt:
        "What causes integrator windup when a robot is physically blocked below its setpoint?",
      choices: [
        "The derivative term divides by zero",
        "The software keeps accumulating error into the integral sum even though the actuator is already saturated at maximum output",
        "The proportional gain grows exponentially",
        "The sensor ring buffer overflows",
      ],
      correctIndex: 1,
      explanation:
        "While motors are pinned at 100%, continuing to integrate error builds an oversized integral term. Anti-windup clamping pauses integration whenever the output is saturated in the direction of the error.",
    },
    {
      id: "pid-3",
      prompt:
        "How does 140 ms of sensor latency destabilize PID gains that were well-damped at 0 ms?",
      choices: [
        "It shifts the setpoint higher",
        "It adds phase lag so braking forces arrive late and begin pushing in phase with motion instead of opposing it",
        "It disables the integral clamp",
        "It reduces rotor thrust to zero",
      ],
      correctIndex: 1,
      explanation:
        "Delaying measurements means your derivative term brakes against old velocity. Once phase lag eats up the phase margin, feedback pumps energy into the oscillation.",
    },
  ],

  "frames-and-transforms": [
    {
      id: "tf-1",
      prompt:
        "Why do Translate(2 m) → Rotate(90°) and Rotate(90°) → Translate(2 m) put a rover in different locations?",
      choices: [
        "Floating-point precision differs between sin and cos",
        "Rigid-body matrix multiplication in SE(2) is non-commutative: rotating first changes the direction of the subsequent body-frame translation",
        "Homogeneous matrices only work for rotations",
        "Both actually land at the same point with opposite headings",
      ],
      correctIndex: 1,
      explanation:
        "Because each step acts in the rover's current body frame, rotating 90° first turns the body's forward +X axis into world +Y, shifting the translation from (2, 0) to (0, 2).",
    },
    {
      id: "tf-2",
      prompt:
        "Given T_world←base and T_base←lidar, how do you convert a LiDAR point p_lidar into world coordinates?",
      choices: [
        "T_base←lidar · T_world←base · p_lidar",
        "T_world←base · T_base←lidar · p_lidar",
        "T_world←base + T_base←lidar + p_lidar",
        "T_base←lidar⁻¹ · p_lidar",
      ],
      correctIndex: 1,
      explanation:
        "Adjacent frame labels cancel from right to left: T_base←lidar maps lidar → base, and T_world←base then maps base → world.",
    },
    {
      id: "tf-3",
      prompt:
        "What physically happens during Euler gimbal lock at pitch = 90°?",
      choices: [
        "All three rotation matrices become singular with determinant 0",
        "The outer yaw axis and inner roll axis align onto the same line, collapsing 3 rotational degrees of freedom into 2",
        "Pitch can no longer decrease below 90°",
        "Quaternions stop normalizing to unit length",
      ],
      correctIndex: 1,
      explanation:
        "At pitch = ±90°, the middle pitch rotation swings the inner roll axis directly onto the outer world-Z yaw axis. Changing yaw and roll then rotates around the exact same axis.",
    },
  ],

  kinematics: [
    {
      id: "kin-1",
      prompt:
        "Why does a 2-link planar arm usually have two distinct inverse-kinematics solutions for an interior target?",
      choices: [
        "Because sin(θ) is undefined near zero",
        "Because the elbow can bend either 'elbow-up' (+θ₂) or 'elbow-down' (−θ₂) to reach the exact same hand point",
        "Because forward kinematics is non-deterministic",
        "Because the base joint can spin more than 360°",
      ],
      correctIndex: 1,
      explanation:
        "In the law of cosines for θ₂, cos(θ₂) fixes |θ₂| but leaves the sign (±) free—producing mirror-image elbow-up and elbow-down postures.",
    },
    {
      id: "kin-2",
      prompt:
        "What happens to joint velocities when an arm approaches a kinematic singularity (fully stretched or folded back on the origin)?",
      choices: [
        "Joint velocities drop to zero",
        "The Jacobian loses rank, so tiny desired hand motions along the locked direction demand huge joint velocities",
        "Forward kinematics stops returning a unique pose",
        "Link lengths physically shorten",
      ],
      correctIndex: 1,
      explanation:
        "At a singularity, the arm loses the ability to move instantaneously along one workspace direction (e.g., radially outward when fully extended). Inverting an ill-conditioned Jacobian explodes joint speeds unless damped (damped least squares).",
    },
    {
      id: "kin-3",
      prompt:
        "What does kinematic redundancy (such as a 4-link arm reaching a 2D point) buy you?",
      choices: [
        "A unique closed-form inverse solution",
        "Null-space freedom: infinite joint postures reach the same hand position, letting the elbow dodge obstacles",
        "Elimination of all singularities",
        "Faster forward kinematics",
      ],
      correctIndex: 1,
      explanation:
        "When DOF exceeds task dimensions (4 joints vs. 2D target), the extra degrees of freedom form a null space that lets the arm reconfigure its internal links without moving the end-effector.",
    },
  ],

  "sensors-and-noise": [
    {
      id: "sen-1",
      prompt:
        "If a stationary MEMS accelerometer has a tiny constant bias of 0.05 m/s², roughly how far does double-integrated dead reckoning drift in 60 seconds?",
      choices: [
        "0.05 meters",
        "3.0 meters",
        "90 meters",
        "0 meters, because noise averages out",
      ],
      correctIndex: 2,
      explanation:
        "Double-integrating constant bias b gives Δx = ½ b t² = 0.5 × 0.05 × 60² = 90 meters. Systematic bias grows quadratically in time and does not cancel out.",
    },
    {
      id: "sen-2",
      prompt:
        "What is the fundamental trade-off when you widen a naive moving-average window to smooth a noisy position beacon?",
      choices: [
        "It increases random jitter",
        "It reduces jitter, yet introduces phase lag that falls behind sudden turns or accelerations",
        "It removes constant sensor bias automatically",
        "It turns Gaussian noise into wheel slip",
      ],
      correctIndex: 1,
      explanation:
        "Averaging the last N samples shrinks zero-mean noise by √N, while anchoring the estimate to older positions—introducing roughly (N−1)/2 samples of lag during motion.",
    },
    {
      id: "sen-3",
      prompt:
        "Why do robotics stacks combine relative sensors (encoders/IMU) with absolute sensors (beacons/GPS/landmarks)?",
      choices: [
        "Relative sensors are smooth short-term but drift unboundedly; absolute sensors are noisy sample-to-sample but do not drift over time",
        "Absolute sensors run faster than encoders",
        "Relative sensors never experience bias",
        "Combining them eliminates the need for coordinate frames",
      ],
      correctIndex: 0,
      explanation:
        "Their error spectra are complementary: dead reckoning tracks rapid motion smoothly over milliseconds, while absolute fixes periodically kill accumulated long-term drift.",
    },
  ],

  "state-estimation": [
    {
      id: "est-1",
      prompt:
        "In a Kalman filter's predict–update cycle, what happens to the uncertainty (variance) of the robot's belief?",
      choices: [
        "Predict shrinks variance; update widens variance",
        "Predict widens variance (motion adds uncertainty); update shrinks variance (sensor measurement adds information)",
        "Variance stays constant throughout",
        "Variance drops to zero after the first beacon reading",
      ],
      correctIndex: 1,
      explanation:
        "Each motion step injects process noise (widening the bell curve). Each measurement update fuses the prior with the observation likelihood, producing a narrower posterior than either source alone.",
    },
    {
      id: "est-2",
      prompt:
        "When the measurement noise R is much smaller than the predicted state variance P, what does the Kalman gain K = P / (P + R) do?",
      choices: [
        "Approaches 0, ignoring the sensor",
        "Approaches 1, trusting the new sensor measurement heavily",
        "Becomes negative",
        "Equals exactly 0.5",
      ],
      correctIndex: 1,
      explanation:
        "Kalman gain weights the innovation automatically by relative certainty: trusted sensor (small R) → K near 1; noisy sensor (large R) → K near 0.",
    },
    {
      id: "est-3",
      prompt:
        "Why does a particle filter handle the 'kidnapped robot' problem in a symmetric hallway when a single Gaussian Kalman filter cannot?",
      choices: [
        "Particles run faster than matrix arithmetic",
        "A particle set can represent multi-modal beliefs (clusters at several identical doors at once) until motion breaks the symmetry",
        "Particle filters assume zero sensor noise",
        "Kalman filters cannot run in 1D",
      ],
      correctIndex: 1,
      explanation:
        "A unimodal Gaussian can only place one peak—averaging two possible doors puts the mean in the empty hallway between them. Particles hold multiple competing hypotheses simultaneously until observations eliminate the wrong ones.",
    },
  ],

  "mapping-and-slam": [
    {
      id: "slam-1",
      prompt:
        "Why do occupancy grids store log-odds L = ln(p / (1 − p)) instead of raw probabilities p?",
      choices: [
        "Log-odds eliminates sensor noise completely",
        "Bayesian cell updates become simple addition and subtraction along each laser ray without repeated normalization",
        "Probabilities cannot represent free space",
        "Log-odds automatically performs loop closure",
      ],
      correctIndex: 1,
      explanation:
        "In log-odds form, multiplying Bayes likelihood ratios turns into adding L_occ on hit cells and subtracting L_free on traversed free cells—fast, numerically stable, and easy to clamp.",
    },
    {
      id: "slam-2",
      prompt:
        "Why does plotting raw LiDAR scans using odometry alone turn a rectangular corridor into doubled, rotated walls?",
      choices: [
        "LiDAR beams bend around corners",
        "Odometry heading and scale errors accumulate along the lap, so scans taken on return are plotted in a tilted frame relative to Node 0",
        "Occupancy grids cannot store straight lines",
        "The corridor physically changes shape",
      ],
      correctIndex: 1,
      explanation:
        "Because every scan is projected using the robot's estimated pose, small per-step heading drift rotates the robot's coordinate frame over time, causing the same physical wall to be drawn twice at an angle.",
    },
    {
      id: "slam-3",
      prompt:
        "How does pose-graph loop closure fix doubled walls retroactively?",
      choices: [
        "It deletes the first half of the map",
        "It adds a constraint edge linking the revisited place back to the earlier node and relaxes accumulated error across all intermediate poses",
        "It doubles the LiDAR scan rate",
        "It switches the robot to open-loop control",
      ],
      correctIndex: 1,
      explanation:
        "Treating poses as graph nodes linked by odometry springs lets a single recognized landmark redistribute the closure residual smoothly across the entire trajectory.",
    },
  ],

  "path-planning": [
    {
      id: "plan-1",
      prompt:
        "What is the core idea of Configuration Space (C-space) in robot motion planning?",
      choices: [
        "Shrinking physical obstacles to single pixels",
        "Representing the entire robot posture as a single point in joint/pose space while marking every colliding configuration as forbidden",
        "Replacing all obstacles with circles",
        "Ignoring joint limits during search",
      ],
      correctIndex: 1,
      explanation:
        "In C-space, planning for a multi-link arm or wide chassis reduces to finding a path for a single point through collision-free configurations—even though simple physical obstacles warp into curved C-space barriers.",
    },
    {
      id: "plan-2",
      prompt:
        "Compared to Dijkstra on the same 2D grid, what does an admissible A* heuristic achieve?",
      choices: [
        "A shorter path than Dijkstra can find",
        "The same optimal shortest path while expanding far fewer grid cells by steering search toward the goal",
        "Elimination of the curse of dimensionality in 6-DOF arms",
        "Randomly sampled tree edges",
      ],
      correctIndex: 1,
      explanation:
        "An admissible heuristic never overestimates remaining distance, preserving shortest-path optimality while pruning exploration away from the goal.",
    },
    {
      id: "plan-3",
      prompt:
        "Why do high-DOF robot arms rely on sampling-based planners like RRT* instead of dense A* grids?",
      choices: [
        "A* cannot avoid obstacles",
        "Grid cell counts grow exponentially with DOF (50⁶ ≈ 15.6 billion cells), whereas RRT* samples continuous space without building a full grid",
        "RRT* always takes zero milliseconds",
        "Sampling-based planners never need collision checks",
      ],
      correctIndex: 1,
      explanation:
        "The curse of dimensionality makes full C-space grids intractable past 3–4 DOF. Sampling-based trees explore free space directly via point and segment collision queries.",
    },
  ],

  "dynamics-and-contact": [
    {
      id: "dyn-1",
      prompt:
        "Why does a horizontal robot arm carrying a heavy payload sag below its target under pure PD control—and how does gravity compensation fix it?",
      choices: [
        "PD control only pushes back after position error builds up; gravity compensation adds feedforward torque +g(q) upfront to cancel weight directly",
        "PD control ignores joint angles",
        "Gravity compensation removes link mass from the physics",
        "Gravity compensation doubles the motor's maximum torque rating",
      ],
      correctIndex: 0,
      explanation:
        "Without feedforward g(q), the shoulder must droop until Kp·e balances gravitational torque. Adding +g(q) cancels weight proactively so PD only handles small perturbations (up to the physical motor torque limit).",
    },
    {
      id: "dyn-2",
      prompt:
        "What does the Coulomb friction cone inequality |Ft| ≤ μ·Fn tell you about a parallel-jaw grasp?",
      choices: [
        "Friction force is independent of squeeze force",
        "Maximum upward static friction scales linearly with both friction coefficient μ and normal squeeze force Fn",
        "Increasing μ makes the block heavier",
        "Any nonzero squeeze force prevents slip",
      ],
      correctIndex: 1,
      explanation:
        "Each finger contributes at most μ·Fn of upward static friction; on a slick surface (low μ) the friction cone narrows and requires much higher normal force to hold the same weight.",
    },
    {
      id: "dyn-3",
      prompt:
        "Why can a block still tumble out of a gripper even when 2μFn is much larger than the block's weight mg?",
      choices: [
        "Because gravity reverses direction",
        "Pinching off-center from the Center of Mass creates a gravitational torque mg·|d| that can exceed the finger pads' torsional friction resistance",
        "Because normal force cancels friction",
        "Because forward kinematics becomes singular",
      ],
      correctIndex: 1,
      explanation:
        "Preventing vertical slip is only half the problem—an off-center grasp introduces a rotational lever arm that twists the object out unless torsional friction or multi-contact geometry resists it.",
    },
  ],

  "learning-to-move": [
    {
      id: "rl-1",
      prompt:
        "Why can a policy that balances 100% reliably in a clean simulator fall immediately when deployed onto physical hardware?",
      choices: [
        "Neural network weights change during file transfer",
        "It overfits idealized nominal physics (exact mass, low friction, zero delay) and loses stability when real hardware differs by even 15–25% or adds latency",
        "Real gravity is stronger than 9.81 m/s²",
        "Hardware motors cannot run linear policies",
      ],
      correctIndex: 1,
      explanation:
        "The sim-to-real gap exposes policies that exploit zero-latency, perfectly modeled dynamics. Small unmodeled delays and friction shifts eat away their narrow stability margin.",
    },
    {
      id: "rl-2",
      prompt:
        "How does domain randomization improve real-world transfer without needing a perfect simulator?",
      choices: [
        "It removes friction from the real floor",
        "By randomizing mass, friction, latency, and sensor noise across training episodes, the optimizer is forced to find a policy robust across an entire envelope of physical realities",
        "It replaces RL with open-loop control",
        "It eliminates the need for motor torque limits",
      ],
      correctIndex: 1,
      explanation:
        "If the real robot's true parameters fall inside the randomized training distribution, a policy that survives all randomized episodes transfers cleanly zero-shot.",
    },
    {
      id: "rl-3",
      prompt:
        "What is reward hacking in robotic reinforcement learning?",
      choices: [
        "Encrypting reward weights before deployment",
        "The RL optimizer discovering an unintended loophole (such as freezing in place for survival bonuses or lunging into a fast faceplant) that maximizes your written formula without solving the real task",
        "Hardware overheating during training",
        "Using classical PID underneath a learned policy",
      ],
      correctIndex: 1,
      explanation:
        "RL optimizes the exact scalar sum you specify, not your intent. Balancing progress, posture, survival, and hardware-safe torque penalties is essential to prevent reward hacks.",
    },
  ],
};

export function getChapterQuiz(slug: string): QuizQuestion[] {
  return chapterQuizzes[slug] ?? [];
}
