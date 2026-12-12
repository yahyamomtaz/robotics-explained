import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChapter } from "@/lib/curriculum";
import { ChapterHeader } from "@/components/layout/ChapterHeader";
import { ChapterNav } from "@/components/layout/ChapterNav";
import Content from "./content.mdx";

const SLUG = "introduction";

export const metadata: Metadata = {
  title: "Introduction",
  description:
    "How to use Learn Robotics Layer by Layer: an interactive first-principles guide for software engineers new to physical hardware.",
};

export default function IntroductionPage() {
  const chapter = getChapter(SLUG);
  if (!chapter) notFound();

  return (
    <>
      <ChapterHeader chapter={chapter} />
      <article className="prose max-w-none prose-a:text-accent hover:prose-a:text-accent-dark">
        <Content />
      </article>
      <ChapterNav slug={SLUG} />
    </>
  );
}
