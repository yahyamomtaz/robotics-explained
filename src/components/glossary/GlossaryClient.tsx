"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { type GlossaryEntry } from "@/lib/glossary";
import { getChapter, getChapterRefLabel } from "@/lib/curriculum";

interface GlossaryClientProps {
  entries: GlossaryEntry[];
}

export function GlossaryClient({ entries }: GlossaryClientProps) {
  const [query, setQuery] = useState("");
  const [openSlugs, setOpenSlugs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash) {
      setOpenSlugs((prev) => ({ ...prev, [hash]: true }));
      const el = document.getElementById(hash);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.term.toLowerCase().includes(q) ||
        e.shortDef.toLowerCase().includes(q) ||
        e.definition.toLowerCase().includes(q)
    );
  }, [entries, query]);

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter terms (e.g. PID, frame, Kalman, singularity)…"
          aria-label="Filter glossary terms"
          className="w-full rounded-xl border border-border bg-surface py-2.5 pr-4 pl-10 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
        />
      </div>

      <div className="text-xs text-muted">
        Showing {filtered.length} of {entries.length} terms · Tap any card to
        expand
      </div>

      <div className="space-y-2.5">
        {filtered.map((entry) => {
          const isOpen = Boolean(openSlugs[entry.slug]);
          const chapter = getChapter(entry.chapterSlug);

          return (
            <div
              key={entry.slug}
              id={entry.slug}
              className="scroll-mt-24 overflow-hidden rounded-xl border border-border bg-widget-bg transition-colors hover:border-foreground/20"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() =>
                  setOpenSlugs((prev) => ({
                    ...prev,
                    [entry.slug]: !prev[entry.slug],
                  }))
                }
                className="flex w-full items-baseline justify-between gap-3 px-4 py-3 text-left"
              >
                <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-3">
                  <span className="font-semibold text-foreground">
                    {entry.term}
                  </span>
                  {!isOpen && (
                    <span className="mt-0.5 block truncate text-xs text-muted sm:mt-0 sm:text-sm">
                      {entry.shortDef}
                    </span>
                  )}
                </div>
                <ChevronRight
                  className={`h-4 w-4 shrink-0 self-center text-muted transition-transform ${
                    isOpen ? "rotate-90" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isOpen && (
                <div className="space-y-3 border-t border-border px-4 py-3.5 text-sm leading-relaxed text-foreground/90">
                  <p>{entry.definition}</p>
                  {entry.csContrast && (
                    <p className="rounded-lg border border-accent/25 bg-accent/10 px-3 py-2 text-xs text-foreground/90">
                      <strong className="text-accent-dark">
                        Software vs. Robotics:
                      </strong>{" "}
                      {entry.csContrast}
                    </p>
                  )}
                  {chapter && (
                    <div className="border-t border-dashed border-border pt-2.5 text-xs text-muted">
                      Introduced in{" "}
                      <Link
                        href={`/${chapter.slug}`}
                        className="font-medium text-accent-dark hover:underline"
                      >
                        {getChapterRefLabel(chapter)}: {chapter.title} →
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
