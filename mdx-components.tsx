import type { MDXComponents } from "mdx/types";
import {
  Callout,
  KeyInsight,
  SimBoundary,
  TryIt,
} from "@/components/mdx/Callouts";
import { Quiz } from "@/components/quiz/Quiz";

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    Callout,
    KeyInsight,
    TryIt,
    SimBoundary,
    Quiz,
    ...components,
  };
}
