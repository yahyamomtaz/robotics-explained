import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChapter } from "@/lib/curriculum";
import { ChapterHeader } from "@/components/layout/ChapterHeader";
import { ChapterNav } from "@/components/layout/ChapterNav";
import Content from "./content.mdx";

const SLUG = "pid-control";

export const metadata: Metadata = {
  title: "PID Control for Robotics, Explained Interactively",
  description:
    "Explore why proportional control oscillates, how derivative damping and integral memory stabilize a hover drone, and how windup and sensor latency break tuned loops.",
};

export default function PidControlPage() {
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
