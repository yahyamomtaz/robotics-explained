import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChapter } from "@/lib/curriculum";
import { getChapterQuiz } from "@/lib/quizzes";
import { ChapterHeader } from "@/components/layout/ChapterHeader";
import { ChapterNav } from "@/components/layout/ChapterNav";
import { Quiz } from "@/components/quiz/Quiz";
import Content from "./content.mdx";

const SLUG = "path-planning";

export const metadata: Metadata = {
  title: "Configuration Space, A*, and RRT* in Robotics",
  description:
    "Watch simple workspace obstacles warp into toroidal Configuration Space barriers, then compare Dijkstra, A*, and sampling-based RRT* planners interactively.",
};

export default function PathPlanningPage() {
  const chapter = getChapter(SLUG);
  if (!chapter) notFound();
  const questions = getChapterQuiz(SLUG);

  return (
    <>
      <ChapterHeader chapter={chapter} />
      <article className="prose max-w-none prose-a:text-accent hover:prose-a:text-accent-dark">
        <Content />
      </article>
      <Quiz chapterSlug={SLUG} questions={questions} />
      <ChapterNav slug={SLUG} />
    </>
  );
}
