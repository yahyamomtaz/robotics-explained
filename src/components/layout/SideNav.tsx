"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { chapters, getChapterRefLabel } from "@/lib/curriculum";

export function SideNav() {
  const pathname = usePathname();
  const readyChapters = chapters.filter((c) => c.ready);

  return (
    <nav
      aria-label="Chapters"
      className="scrollbar-autohide sticky top-14 hidden h-[calc(100vh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r border-border py-6 pr-4 lg:block"
    >
      <div className="mb-3 px-2.5 text-xs font-semibold uppercase tracking-wider text-muted">
        Chapters
      </div>
      <ul className="space-y-1">
        {readyChapters.map((chapter) => {
          const href = `/${chapter.slug}`;
          const active = pathname === href;
          return (
            <li key={chapter.slug}>
              <Link
                href={href}
                className={`block rounded-lg px-2.5 py-2 text-sm transition-colors ${
                  active
                    ? "bg-accent/10 font-semibold text-accent-dark"
                    : "text-muted hover:bg-surface hover:text-foreground"
                }`}
              >
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider opacity-75">
                  {getChapterRefLabel(chapter)}
                </span>
                <span>{chapter.title}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
