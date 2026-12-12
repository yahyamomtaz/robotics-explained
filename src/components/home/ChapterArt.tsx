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
              fill="#ffffff"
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
            fill="#1a1a2e"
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
          <circle cx={24} cy={108} r={4} fill="#1a1a2e" />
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
            <circle cx={0} cy={0} r={3.5} fill="#1a1a2e" />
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
            <circle cx={0} cy={0} r={3.5} fill="#1a1a2e" />
          </g>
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
