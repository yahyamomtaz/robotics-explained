interface ChapterArtProps {
  slug: string;
  accent: string;
}

/**
 * Minimal geometric 16:9 chapter card illustrations matching the visual style
 * of Learn AI Layer by Layer.
 */
export function ChapterArt({ slug, accent }: ChapterArtProps) {
  switch (slug) {
    case "sense-think-act":
      return (
        <svg viewBox="0 0 240 135" className="h-full w-full" aria-hidden="true">
          <line
            x1={28}
            y1={72}
            x2={204}
            y2={72}
            stroke={accent}
            strokeOpacity={0.35}
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
          <path
            d="M 28 72 Q 110 72 178 106"
            fill="none"
            stroke="#94a3b8"
            strokeWidth={2}
            strokeDasharray="3 3"
          />
          <path
            d="M 28 72 C 74 72, 92 92, 128 78 C 156 67, 174 72, 202 72"
            fill="none"
            stroke={accent}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          <circle
            cx={202}
            cy={72}
            r={14}
            fill={accent}
            fillOpacity={0.14}
            stroke={accent}
            strokeWidth={1.75}
          />
          <circle cx={202} cy={72} r={3.5} fill={accent} />
          {[
            [62, 74],
            [98, 84],
            [134, 76],
            [168, 72],
          ].map(([cx, cy]) => (
            <circle
              key={`${cx}-${cy}`}
              cx={cx}
              cy={cy}
              r={3}
              fill="#0f141f"
              stroke={accent}
              strokeWidth={1.75}
            />
          ))}
          <rect
            x={20}
            y={64}
            width={16}
            height={16}
            rx={3}
            fill="#e6ebf5"
          />
        </svg>
      );

    case "pid-control":
      return (
        <svg viewBox="0 0 240 135" className="h-full w-full" aria-hidden="true">
          {/* Setpoint target line */}
          <line
            x1={24}
            y1={46}
            x2={216}
            y2={46}
            stroke={accent}
            strokeOpacity={0.45}
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
          {/* Unstable P-only oscillation */}
          <path
            d="M 24 108 C 44 108, 52 18, 76 18 C 98 18, 108 82, 130 82 C 152 82, 162 22, 184 22 C 200 22, 208 66, 216 66"
            fill="none"
            stroke="#94a3b8"
            strokeWidth={1.75}
            strokeDasharray="3 3"
          />
          {/* Smooth critically damped PID response */}
          <path
            d="M 24 108 C 52 108, 66 36, 98 40 C 122 43, 142 46, 216 46"
            fill="none"
            stroke={accent}
            strokeWidth={2.75}
            strokeLinecap="round"
          />
          <circle cx={24} cy={108} r={4} fill="#e6ebf5" />
          <circle cx={216} cy={46} r={4.5} fill={accent} />
        </svg>
      );

    case "frames-and-transforms":
      return (
        <svg viewBox="0 0 240 135" className="h-full w-full" aria-hidden="true">
          {/* World frame W */}
          <g transform="translate(42, 98)">
            <line x1={0} y1={0} x2={34} y2={0} stroke="#ef4444" strokeWidth={2} />
            <line x1={0} y1={0} x2={0} y2={-34} stroke="#10b981" strokeWidth={2} />
            <circle cx={0} cy={0} r={3.5} fill="#e6ebf5" />
          </g>
          {/* Dashed transform arcs */}
          <path
            d="M 46 95 Q 84 62 122 68"
            fill="none"
            stroke={accent}
            strokeWidth={1.75}
            strokeDasharray="4 3"
          />
          <path
            d="M 126 66 Q 158 46 186 44"
            fill="none"
            stroke={accent}
            strokeWidth={1.75}
            strokeDasharray="4 3"
          />
          {/* Rotated Base frame B */}
          <g transform="translate(124, 68) rotate(-28)">
            <line x1={0} y1={0} x2={30} y2={0} stroke="#ef4444" strokeWidth={2} />
            <line x1={0} y1={0} x2={0} y2={-30} stroke="#10b981" strokeWidth={2} />
            <circle cx={0} cy={0} r={3.5} fill={accent} />
          </g>
          {/* Rotated Sensor frame S */}
          <g transform="translate(188, 44) rotate(22)">
            <line x1={0} y1={0} x2={24} y2={0} stroke="#3b82f6" strokeWidth={2} />
            <line x1={0} y1={0} x2={0} y2={-24} stroke="#8b5cf6" strokeWidth={2} />
            <circle cx={0} cy={0} r={3.5} fill="#e6ebf5" />
          </g>
        </svg>
      );

    case "kinematics":
      return (
        <svg viewBox="0 0 240 135" className="h-full w-full" aria-hidden="true">
          {/* Reachable arc */}
          <circle
            cx={64}
            cy={96}
            r={92}
            fill="none"
            stroke={accent}
            strokeOpacity={0.3}
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
          {/* Alternate elbow-up ghost */}
          <polyline
            points="64,96 106,36 168,54"
            fill="none"
            stroke={accent}
            strokeOpacity={0.3}
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="4 3"
          />
          {/* Active 2-link arm */}
          <line
            x1={64}
            y1={96}
            x2={128}
            y2={98}
            stroke="#e6ebf5"
            strokeWidth={5.5}
            strokeLinecap="round"
          />
          <line
            x1={128}
            y1={98}
            x2={168}
            y2={54}
            stroke={accent}
            strokeWidth={4.5}
            strokeLinecap="round"
          />
          <circle cx={64} cy={96} r={5} fill="#0f141f" stroke="#e6ebf5" strokeWidth={2} />
          <circle cx={128} cy={98} r={4.5} fill="#0f141f" stroke="#e6ebf5" strokeWidth={2} />
          <circle cx={168} cy={54} r={10} fill={accent} fillOpacity={0.16} stroke={accent} strokeWidth={1.5} />
          <circle cx={168} cy={54} r={3.5} fill="#10b981" />
        </svg>
      );

    case "sensors-and-noise":
      return (
        <svg viewBox="0 0 240 135" className="h-full w-full" aria-hidden="true">
          {/* True clean square */}
          <rect
            x={58}
            y={30}
            width={76}
            height={76}
            fill="none"
            stroke="#e6ebf5"
            strokeOpacity={0.45}
            strokeWidth={1.75}
            strokeDasharray="4 3"
          />
          {/* Drifting odometry square */}
          <polyline
            points="58,106 138,98 154,24 84,18 76,84"
            fill="none"
            stroke={accent}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Scattered sensor dots */}
          {[
            [178, 42],
            [192, 54],
            [184, 68],
            [202, 76],
            [188, 92],
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={2.8} fill={accent} fillOpacity={0.6} />
          ))}
          <circle cx={58} cy={106} r={4} fill="#10b981" />
          <circle cx={76} cy={84} r={4} fill="#ef4444" />
        </svg>
      );

    case "state-estimation":
      return (
        <svg viewBox="0 0 240 135" className="h-full w-full" aria-hidden="true">
          <line x1={22} y1={104} x2={218} y2={104} stroke="#334155" strokeWidth={1.5} />
          {/* Wide prior bell curve */}
          <path
            d="M 24 104 C 52 104, 68 68, 96 68 C 124 68, 140 104, 168 104"
            fill="none"
            stroke="#94a3b8"
            strokeWidth={1.75}
            strokeDasharray="4 3"
          />
          {/* Wide sensor bell curve */}
          <path
            d="M 86 104 C 114 104, 130 72, 158 72 C 186 72, 200 104, 218 104"
            fill="none"
            stroke="#f59e0b"
            strokeWidth={1.75}
          />
          {/* Sharp fused posterior curve */}
          <path
            d="M 84 104 C 106 104, 114 28, 128 28 C 142 28, 150 104, 172 104 Z"
            fill={accent}
            fillOpacity={0.18}
          />
          <path
            d="M 84 104 C 106 104, 114 28, 128 28 C 142 28, 150 104, 172 104"
            fill="none"
            stroke={accent}
            strokeWidth={2.5}
          />
          <circle cx={128} cy={104} r={4} fill="#e6ebf5" />
        </svg>
      );

    case "mapping-and-slam":
      return (
        <svg viewBox="0 0 240 135" className="h-full w-full" aria-hidden="true">
          {/* Drifted ghost rectangle */}
          <rect
            x={46}
            y={26}
            width={148}
            height={82}
            fill="none"
            stroke="#94a3b8"
            strokeOpacity={0.45}
            strokeWidth={1.75}
            strokeDasharray="4 3"
            transform="rotate(6 120 67)"
          />
          {/* Crisp loop-closed room rectangle */}
          <rect
            x={46}
            y={26}
            width={148}
            height={82}
            fill={accent}
            fillOpacity={0.09}
            stroke={accent}
            strokeWidth={2.25}
          />
          {/* LiDAR rays from rover */}
          {[0, 40, 80, 130, 180, 230, 290, 330].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={92}
                y1={68}
                x2={92 + Math.cos(rad) * 34}
                y2={68 + Math.sin(rad) * 28}
                stroke={accent}
                strokeOpacity={0.45}
                strokeWidth={1.25}
              />
            );
          })}
          {/* Pose graph nodes */}
          <polyline
            points="66,86 172,86 172,46 66,46 66,86"
            fill="none"
            stroke="#e6ebf5"
            strokeOpacity={0.65}
            strokeWidth={1.5}
            strokeDasharray="3 3"
          />
          <circle cx={92} cy={68} r={5.5} fill="#3b82f6" stroke="#e6ebf5" strokeWidth={1.75} />
          <circle cx={66} cy={86} r={4} fill="#34d399" />
        </svg>
      );

    case "path-planning":
      return (
        <svg viewBox="0 0 240 135" className="h-full w-full" aria-hidden="true">
          {/* U-trap obstacles */}
          <rect x={106} y={32} width={14} height={70} rx={2} fill="#334155" />
          <rect x={76} y={32} width={38} height={12} rx={2} fill="#334155" />
          <rect x={76} y={90} width={38} height={12} rx={2} fill="#334155" />
          {/* RRT branches */}
          <path
            d="M 42 68 L 62 52 L 56 26 M 62 52 L 88 64 M 42 68 L 66 82 L 56 112 M 56 26 L 118 20 L 166 36 L 196 68 M 118 20 L 146 16"
            fill="none"
            stroke={accent}
            strokeOpacity={0.45}
            strokeWidth={1.5}
          />
          {/* Planned shortest path */}
          <path
            d="M 42 68 C 52 38, 66 18, 118 20 C 156 22, 174 42, 196 68"
            fill="none"
            stroke="#34d399"
            strokeWidth={2.75}
            strokeLinecap="round"
          />
          <circle cx={42} cy={68} r={5} fill="#3b82f6" stroke="#e6ebf5" strokeWidth={1.5} />
          <circle cx={196} cy={68} r={5.5} fill={accent} />
        </svg>
      );

    case "dynamics-and-contact":
      return (
        <svg viewBox="0 0 240 135" className="h-full w-full" aria-hidden="true">
          {/* Gripper jaws */}
          <rect x={68} y={54} width={14} height={28} rx={2} fill="#475569" />
          <rect x={158} y={54} width={14} height={28} rx={2} fill="#475569" />
          {/* Held block */}
          <rect
            x={82}
            y={34}
            width={76}
            height={68}
            rx={5}
            fill={accent}
            fillOpacity={0.14}
            stroke={accent}
            strokeWidth={2}
          />
          {/* Friction cones */}
          <polygon
            points="82,68 112,50 112,86"
            fill="#34d399"
            fillOpacity={0.25}
            stroke="#34d399"
            strokeWidth={1.25}
            strokeDasharray="3 2"
          />
          <polygon
            points="158,68 128,50 128,86"
            fill="#34d399"
            fillOpacity={0.25}
            stroke="#34d399"
            strokeWidth={1.25}
            strokeDasharray="3 2"
          />
          {/* CoM + weight vector */}
          <circle cx={120} cy={68} r={4.5} fill="#e6ebf5" />
          <line x1={120} y1={72} x2={120} y2={94} stroke="#f87171" strokeWidth={2} />
          <polygon points="116,91 124,91 120,98" fill="#f87171" />
        </svg>
      );

    case "learning-to-move":
      return (
        <svg viewBox="0 0 240 135" className="h-full w-full" aria-hidden="true">
          {/* Rail */}
          <line x1={26} y1={104} x2={214} y2={104} stroke="#334155" strokeWidth={2.5} strokeLinecap="round" />
          {/* Ghost randomized episodes */}
          <line x1={120} y1={96} x2={100} y2={36} stroke={accent} strokeOpacity={0.28} strokeWidth={3} strokeLinecap="round" strokeDasharray="3 3" />
          <line x1={120} y1={96} x2={140} y2={38} stroke={accent} strokeOpacity={0.28} strokeWidth={3} strokeLinecap="round" strokeDasharray="3 3" />
          {/* Balanced cart-pole */}
          <rect x={102} y={92} width={36} height={14} rx={3} fill="#e6ebf5" stroke={accent} strokeWidth={1.75} />
          <line x1={120} y1={92} x2={120} y2={30} stroke={accent} strokeWidth={4.5} strokeLinecap="round" />
          <circle cx={120} cy={30} r={6} fill="#fbbf24" />
          <circle cx={120} cy={92} r={3.5} fill="#0f141f" stroke="#e6ebf5" strokeWidth={1.5} />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 240 135" className="h-full w-full" aria-hidden="true">
          <circle
            cx={120}
            cy={68}
            r={28}
            fill={accent}
            fillOpacity={0.12}
            stroke={accent}
            strokeWidth={1.75}
          />
          <circle cx={120} cy={68} r={6} fill={accent} />
        </svg>
      );
  }
}
