import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-14 max-w-7xl items-center px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-foreground"
        >
          <span className="text-lg">Learn Robotics Layer by Layer</span>
        </Link>
        <nav
          aria-label="Primary"
          className="ml-auto flex items-center gap-6 text-sm text-muted"
        >
          <Link
            href="/introduction"
            className="whitespace-nowrap transition-colors hover:text-foreground"
          >
            Introduction
          </Link>
          <Link
            href="/sense-think-act"
            className="whitespace-nowrap transition-colors hover:text-foreground"
          >
            Chapter 1
          </Link>
        </nav>
      </div>
    </header>
  );
}
