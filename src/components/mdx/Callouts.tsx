import type { ReactNode } from "react";

interface CalloutProps {
  type?: "info" | "warning" | "tip";
  title?: string;
  children: ReactNode;
}

const calloutStyles = {
  info: "border-accent/30 bg-accent/5",
  warning: "border-warning/30 bg-warning/5",
  tip: "border-success/30 bg-success/5",
};

const calloutIcons = {
  info: "i",
  warning: "!",
  tip: "\u2713",
};

export function Callout({
  type = "info",
  title,
  children,
}: CalloutProps) {
  return (
    <div
      className={`my-6 rounded-lg border-l-4 p-4 ${calloutStyles[type]}`}
      role="note"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-foreground/10 text-xs font-bold">
          {calloutIcons[type]}
        </span>
        <div className="min-w-0">
          {title && (
            <div className="mb-1 font-semibold text-foreground">{title}</div>
          )}
          <div className="text-sm leading-relaxed text-foreground/80 [&>p]:my-1">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export function KeyInsight({
  title = "Key Insight",
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className="my-8 rounded-xl border border-accent/20 bg-gradient-to-r from-accent/5 to-transparent p-6">
      <div className="mb-2 text-xs font-bold uppercase tracking-widest text-accent">
        {title}
      </div>
      <div className="text-lg leading-relaxed text-foreground [&>p]:my-1">
        {children}
      </div>
    </div>
  );
}

export function TryIt({
  title = "Try it",
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className="my-6 rounded-xl border border-success/25 bg-success/5 p-5">
      <div className="mb-1.5 text-xs font-bold uppercase tracking-widest text-success">
        {title}
      </div>
      <div className="text-sm leading-relaxed text-foreground/80 [&>p]:my-1">
        {children}
      </div>
    </div>
  );
}

export function SimBoundary({
  title = "Where this simulation diverges from hardware",
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className="my-8 rounded-lg border border-border bg-surface p-5">
      <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-muted">
        {title}
      </div>
      <div className="text-sm leading-relaxed text-foreground/80 [&>p]:my-1">
        {children}
      </div>
    </div>
  );
}
