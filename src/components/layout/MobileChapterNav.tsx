"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { chapters, getChapterRefLabel } from "@/lib/curriculum";

export function MobileChapterNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const readyChapters = chapters.filter((c) => c.ready);
  const current = readyChapters.find((c) => `/${c.slug}` === pathname);

  return (
    <div className="mb-6 lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-chapter-drawer"
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-left text-sm transition-colors hover:border-foreground/20"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {open ? (
            <X className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          ) : (
            <Menu className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          )}
          <span className="truncate font-semibold text-foreground">
            {current
              ? `${getChapterRefLabel(current)}: ${current.title}`
              : "Switch chapter"}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <nav
          id="mobile-chapter-drawer"
          aria-label="Chapters"
          className="mt-2 rounded-xl border border-border bg-widget-bg p-2 shadow-md"
        >
          <ul className="space-y-1">
            {readyChapters.map((chapter) => {
              const href = `/${chapter.slug}`;
              const active = pathname === href;
              return (
                <li key={chapter.slug}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    className={`block rounded-lg px-3 py-2 text-sm transition-colors ${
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
      )}
    </div>
  );
}
