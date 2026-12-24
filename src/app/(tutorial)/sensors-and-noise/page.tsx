import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChapter } from "@/lib/curriculum";
import { getChapterQuiz } from "@/lib/quizzes";
import { ChapterHeader } from "@/components/layout/ChapterHeader";
import { ChapterNav } from "@/components/layout/ChapterNav";
import { Quiz } from "@/components/quiz/Quiz";
import Content from "./content.mdx";

const SLUG = "sensors-and-noise";

export const metadata: Metadata = {
  title: "Robot Sensors, IMU Drift, and Dead Reckoning",
  description:
    "Watch tiny gyro and wheel-encoder biases accumulate around a closed loop, see quadratic accelerometer drift, and test why moving averages introduce lag.",
};

export default function SensorsAndNoisePage() {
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
