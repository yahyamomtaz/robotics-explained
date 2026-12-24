import type { ReactNode } from "react";
import { SideNav } from "@/components/layout/SideNav";
import { MobileChapterNav } from "@/components/layout/MobileChapterNav";

export default function TutorialLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-7xl px-6">
      <SideNav />
      <main className="min-w-0 flex-1 py-8 lg:py-10 lg:pl-12">
        <div className="mx-auto max-w-[72ch]">
          <MobileChapterNav />
          {children}
        </div>
      </main>
    </div>
  );
}
