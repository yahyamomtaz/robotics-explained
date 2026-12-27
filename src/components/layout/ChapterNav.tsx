import Link from "next/link";
import { getAdjacentChapters, getChapterRefLabel } from "@/lib/curriculum";
import { getPartOf } from "@/lib/learning-path";
import { ChapterArt } from "@/components/home/ChapterArt";

interface ChapterNavProps {
  slug: string;
}

export function ChapterNav({ slug }: ChapterNavProps) {
  const { prev, next } = getAdjacentChapters(slug);
  const nextPart = next ? getPartOf(next.slug) : undefined;

  return (
    <nav
      aria-label="Chapter navigation"
      className="mt-16 border-t border-border pt-10"
    >
      {next ? (
        <Link
          href={`/${next.slug}`}
          className="group block overflow-hidden rounded-2xl border border-border bg-widget-bg shadow-sm transition-all hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-md"
        >
          <div className="grid sm:grid-cols-[200px_1fr]">
            {nextPart && (
              <div
                className="flex items-center justify-center border-b border-border/60 sm:border-r sm:border-b-0"
                style={{ backgroundColor: `${nextPart.part.accent}14` }}
              >
                <ChapterArt
                  slug={next.slug}
                  accent={nextPart.part.accent}
                />
              </div>
            )}
            <div className="p-5">
              <div
                className="font-mono text-xs font-semibold uppercase tracking-wider"
                style={{
                  color: nextPart ? nextPart.part.ink : "var(--color-accent-dark)",
                }}
              >
                Up next · {getChapterRefLabel(next)}
              </div>
              <div className="mt-1 text-lg font-bold text-foreground group-hover:text-accent-dark">
                {next.title}
              </div>
              <p className="mt-0.5 text-sm text-muted">{next.subtitle}</p>
              <p className="mt-2 text-sm leading-relaxed text-foreground/80">
                {next.description}
              </p>
              <div className="mt-4 text-sm font-semibold text-accent group-hover:text-accent-dark">
                Continue →
              </div>
            </div>
          </div>
        </Link>
      ) : (
        <div className="rounded-2xl border border-success/30 bg-success/5 p-6">
          <div className="font-mono text-xs font-semibold uppercase tracking-wider text-success">
            Curriculum Complete · Chapters 1–10
          </div>
          <h2 className="mt-1 text-lg font-bold text-foreground">
            You&apos;ve completed Learn Robotics Layer by Layer
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            You have worked through open-loop wheel drift, PID loops,
            kinematics, Kalman and particle filters, SLAM, C-space planning,
            contact dynamics, and sim-to-real RL.
          </p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
            <Link
              href="/glossary"
              className="text-accent-dark hover:underline"
            >
              Browse the Robotics Glossary →
            </Link>
            <Link href="/" className="text-muted hover:text-foreground">
              Back to all chapters
            </Link>
          </div>
        </div>
      )}

      {prev && (
        <div className="mt-6">
          <Link
            href={`/${prev.slug}`}
            className="text-sm font-medium text-muted transition-colors hover:text-foreground"
          >
            ← Previous: {prev.title}
          </Link>
        </div>
      )}
    </nav>
  );
}
