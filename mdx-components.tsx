import type { MDXComponents } from "mdx/types";
import {
  Callout,
  KeyInsight,
  SimBoundary,
  TryIt,
} from "@/components/mdx/Callouts";

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    Callout,
    KeyInsight,
    TryIt,
    SimBoundary,
    ...components,
  };
}
