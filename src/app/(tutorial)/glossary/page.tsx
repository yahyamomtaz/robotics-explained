import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChapter } from "@/lib/curriculum";
import { glossaryEntries } from "@/lib/glossary";
import { ChapterHeader } from "@/components/layout/ChapterHeader";
import { GlossaryClient } from "@/components/glossary/GlossaryClient";

const SLUG = "glossary";

export const metadata: Metadata = {
  title: "Robotics Glossary",
  description:
    "Core robotics terms used in Robotics Explained, with concise definitions, software-vs-robotics notes, and chapter backlinks.",
};

export default function GlossaryPage() {
  const chapter = getChapter(SLUG);
  if (!chapter) notFound();

  return (
    <>
      <ChapterHeader chapter={chapter} />
      <GlossaryClient entries={glossaryEntries} />
    </>
  );
}
