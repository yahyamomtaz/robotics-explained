import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChapter } from "@/lib/curriculum";
import { getChapterQuiz } from "@/lib/quizzes";
import { ChapterHeader } from "@/components/layout/ChapterHeader";
import { ChapterNav } from "@/components/layout/ChapterNav";
import { Quiz } from "@/components/quiz/Quiz";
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
