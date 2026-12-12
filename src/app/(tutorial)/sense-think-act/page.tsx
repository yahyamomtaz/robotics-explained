import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChapter } from "@/lib/curriculum";
import { ChapterHeader } from "@/components/layout/ChapterHeader";
import { ChapterNav } from "@/components/layout/ChapterNav";
import Content from "./content.mdx";

const SLUG = "sense-think-act";

export const metadata: Metadata = {
  title: "Sense, Think, Act: Why Open-Loop Robotics Code Fails",
  description:
    "Explore why timed robot commands fail on real floors, how closed-loop feedback fixes drift, why bang-bang control chatters, and how loop frequency determines stability.",
};

export default function SenseThinkActPage() {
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
