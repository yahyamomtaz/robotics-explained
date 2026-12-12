import type { Chapter } from "@/lib/curriculum";

interface ChapterHeaderProps {
  chapter: Chapter;
}

export function ChapterHeader({ chapter }: ChapterHeaderProps) {
  return (
    <header className="mb-10">
      <h1 className="mb-0 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        {chapter.title}
      </h1>
      <p className="mt-2 text-lg text-muted">{chapter.subtitle}</p>
    </header>
  );
}
