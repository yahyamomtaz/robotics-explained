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
          className="group block overflow-hidden rounded-2xl border border-border bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="grid sm:grid-cols-[200px_1fr]">
            {nextPart && (
              <div
                className="flex items-center justify-center border-b border-border/60 sm:border-r sm:border-b-0"
                style={{ backgroundColor: `${nextPart.part.accent}0d` }}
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
        <div className="rounded-2xl border border-dashed border-border bg-surface/60 p-6">
          <h2 className="text-lg font-bold text-foreground">
            You&apos;ve reached the end of the tutorial, for now
          </h2>
          <p className="mt-1 text-sm text-muted">
            Chapter 2 (Feedback and PID Control) and Chapter 3 (Coordinate
            Frames and Transforms) are up next on the roadmap.
          </p>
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
