import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChapter } from "@/lib/curriculum";
import { getChapterQuiz } from "@/lib/quizzes";
import { ChapterHeader } from "@/components/layout/ChapterHeader";
import { ChapterNav } from "@/components/layout/ChapterNav";
import { Quiz } from "@/components/quiz/Quiz";
import Content from "./content.mdx";

const SLUG = "frames-and-transforms";

export const metadata: Metadata = {
  title: "Coordinate Frames and Rigid Transforms in Robotics",
  description:
    "Discover why translation and rotation do not commute, chain world → base → sensor homogeneous matrices, and trigger 3D Euler gimbal lock interactively.",
};

export default function FramesAndTransformsPage() {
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
