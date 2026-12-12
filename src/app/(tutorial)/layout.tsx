import type { ReactNode } from "react";
import { SideNav } from "@/components/layout/SideNav";

export default function TutorialLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-7xl px-6">
      <SideNav />
      <main className="min-w-0 flex-1 py-10 lg:pl-12">
        <div className="mx-auto max-w-[72ch]">{children}</div>
      </main>
    </div>
  );
}
