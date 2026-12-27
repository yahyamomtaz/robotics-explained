import Link from "next/link";
import { getChapter, getMainChapters } from "@/lib/curriculum";
import { getWidgetCount, learningPath } from "@/lib/learning-path";
import { ChapterCard } from "@/components/home/ChapterCard";

export default function HomePage() {
  const mainChapters = getMainChapters();
  const readyChapters = mainChapters.filter((c) => c.ready);
  const upcomingChapters = mainChapters.filter((c) => !c.ready);
  const totalWidgets = readyChapters.reduce(
    (sum, c) => sum + getWidgetCount(c.slug),
    0
  );

  return (
    <main className="mx-auto max-w-6xl px-6 pb-24">
      <div className="mx-auto max-w-3xl py-14 text-center sm:py-16">
        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          Learn Robotics Layer by Layer
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-muted">
          A hands-on guide to how robots move, sense, and stay stable, written
          for software engineers new to hardware. Every chapter includes
          interactive simulations you can adjust and push until they fail.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted">
          <span>
            <span className="font-semibold text-foreground">
              {readyChapters.length}
            </span>{" "}
            {readyChapters.length === 1 ? "chapter" : "chapters"} live
          </span>
          <span>
            <span className="font-semibold text-foreground">{totalWidgets}</span>{" "}
            interactive widgets
          </span>
          <span>Free, no hardware required</span>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/sense-think-act"
            className="rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-accent-dark"
          >
            Start with Chapter 1
          </Link>
          <Link
            href="/introduction"
            className="text-sm font-medium text-accent hover:text-accent-dark"
          >
            or read the introduction →
          </Link>
        </div>
      </div>

      {/* Horizontal part summary bar */}
      <nav aria-label="Parts of the course" className="mx-auto max-w-4xl">
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {learningPath.map((part, i) => (
            <li key={part.title}>
              <a
                href={`#part-${i + 1}`}
                className="block rounded-xl border border-border bg-widget-bg p-3 transition-colors hover:border-foreground/25"
              >
                <div
                  className="h-1.5 rounded-full"
                  style={{ backgroundColor: part.accent }}
                />
                <div
                  className="mt-2 font-mono text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: part.ink }}
                >
                  Part {i + 1} · {part.slugs.length}{" "}
                  {part.slugs.length === 1 ? "chapter" : "chapters"}
                </div>
                <div className="text-sm font-semibold text-foreground">
                  {part.title}
                </div>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* Numbered learning-path timeline */}
      <ol className="mt-14">
        {learningPath.map((part, i) => {
          const next = learningPath[i + 1];
          const partChapters = part.slugs
            .map((slug) => getChapter(slug))
            .filter((c): c is NonNullable<typeof c> => Boolean(c));

          return (
            <li
              key={part.title}
              id={`part-${i + 1}`}
              className="relative scroll-mt-20 pb-14 pl-14 sm:pl-20"
            >
              {next && (
                <div
                  aria-hidden="true"
                  className="absolute top-12 bottom-0 left-[18px] w-1 rounded-full opacity-35 sm:left-[26px]"
                  style={{
                    background: `linear-gradient(${part.accent}, ${next.accent})`,
                  }}
                />
              )}
              <div
                aria-hidden="true"
                className="absolute top-0 left-0 flex h-10 w-10 items-center justify-center rounded-full font-mono text-lg font-bold text-white shadow-md sm:h-14 sm:w-14 sm:text-2xl"
                style={{ backgroundColor: part.accent }}
              >
                {i + 1}
              </div>
              <div className="mb-5 max-w-2xl pt-1 sm:pt-2">
                <div
                  className="font-mono text-xs font-semibold uppercase tracking-wider"
                  style={{ color: part.ink }}
                >
                  Part {i + 1}
                </div>
                <h2 className="text-2xl font-bold text-foreground">
                  {part.title}
                </h2>
                <p className="mt-1 text-muted">{part.promise}</p>
              </div>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5">
                {partChapters.map((chapter) =>
                  chapter.ready ? (
                    <ChapterCard
                      key={chapter.slug}
                      chapter={chapter}
                      accent={part.accent}
                      ink={part.ink}
                      widgetCount={getWidgetCount(chapter.slug)}
                    />
                  ) : (
                    <div
                      key={chapter.slug}
                      className="flex flex-col rounded-2xl border border-dashed border-border bg-surface/60 p-4"
                    >
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Chapter {chapter.id} · Coming soon
                      </span>
                      <h3 className="mt-1 font-semibold text-foreground">
                        {chapter.title}
                      </h3>
                      <p className="mt-0.5 text-sm text-muted">
                        {chapter.subtitle}
                      </p>
                    </div>
                  )
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {upcomingChapters.length > 0 && (
        <section aria-labelledby="roadmap-summary" className="mt-4 border-t border-border pt-10">
          <h2 id="roadmap-summary" className="text-lg font-bold text-foreground">
            What&apos;s coming next
          </h2>
          <p className="mt-1 text-sm text-muted">
            {upcomingChapters.length} more chapters are planned, building from
            PID control and transforms up through SLAM, C-space planning, and
            sim-to-real reinforcement learning.
          </p>
        </section>
      )}
    </main>
  );
}
