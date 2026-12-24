import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-14 max-w-7xl items-center px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-foreground"
        >
          <span className="text-base sm:text-lg">
            Learn Robotics Layer by Layer
          </span>
        </Link>
        <nav
          aria-label="Primary"
          className="ml-auto flex items-center gap-5 text-sm text-muted"
        >
          <Link
            href="/"
            className="whitespace-nowrap transition-colors hover:text-foreground"
          >
            Chapters
          </Link>
          <Link
            href="/glossary"
            className="whitespace-nowrap transition-colors hover:text-foreground"
          >
            Glossary
          </Link>
          <Link
            href="/introduction"
            className="hidden whitespace-nowrap transition-colors hover:text-foreground sm:inline"
          >
            Intro
          </Link>
        </nav>
      </div>
    </header>
  );
}
