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
          {/* Ideal dashed straight line */}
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
          {/* Drifting open-loop path */}
          <path
            d="M 28 72 Q 110 72 178 106"
            fill="none"
            stroke="#94a3b8"
            strokeWidth={2}
            strokeDasharray="3 3"
          />
          {/* Corrected closed-loop curve */}
          <path
            d="M 28 72 C 74 72, 92 92, 128 78 C 156 67, 174 72, 202 72"
            fill="none"
            stroke={accent}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          {/* Target pad */}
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
          {/* Sample dots along closed-loop curve */}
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
          {/* Rover icon */}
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
