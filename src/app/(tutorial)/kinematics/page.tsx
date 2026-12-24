import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChapter } from "@/lib/curriculum";
import { getChapterQuiz } from "@/lib/quizzes";
import { ChapterHeader } from "@/components/layout/ChapterHeader";
import { ChapterNav } from "@/components/layout/ChapterNav";
import { Quiz } from "@/components/quiz/Quiz";
import Content from "./content.mdx";

const SLUG = "kinematics";

export const metadata: Metadata = {
  title: "Forward and Inverse Kinematics, Interactive",
  description:
    "Build a 3-link arm with forward kinematics, drag a target through elbow-up/down flips and singularities in inverse kinematics, and explore redundant null-space obstacle avoidance.",
};

export default function KinematicsPage() {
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
