"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ChevronDown, RotateCcw, XCircle } from "lucide-react";

export interface QuizQuestion {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

interface QuizProps {
  chapterSlug: string;
  questions: QuizQuestion[];
}

interface StoredQuizState {
  answers: Record<string, number>;
}

export function Quiz({ chapterSlug, questions }: QuizProps) {
  const storageKey = `robotics-explained:quiz:${chapterSlug}`;
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredQuizState;
        if (parsed && typeof parsed.answers === "object") {
          setAnswers(parsed.answers);
        }
      }
    } catch {
      // Ignore storage read errors (e.g., private browsing mode).
    } finally {
      setHydrated(true);
    }
  }, [storageKey]);

  const persist = (nextAnswers: Record<string, number>) => {
    setAnswers(nextAnswers);
    try {
      const payload: StoredQuizState = { answers: nextAnswers };
      window.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore quota or storage write errors.
    }
  };

  const handleSelect = (questionId: string, choiceIndex: number) => {
    if (answers[questionId] !== undefined) return;
    const next = { ...answers, [questionId]: choiceIndex };
    persist(next);
    setExpandedIds((prev) => ({ ...prev, [questionId]: true }));
  };

  const handleReset = () => {
    persist({});
    setExpandedIds({});
  };

  const answeredCount = questions.filter((q) => answers[q.id] !== undefined).length;
  const correctCount = questions.filter(
    (q) => answers[q.id] === q.correctIndex
  ).length;
  const activeIndex = questions.findIndex((q) => answers[q.id] === undefined);
  const allDone = answeredCount === questions.length;

  return (
    <section
      aria-label="Check your understanding"
      className="not-prose my-12 rounded-2xl border border-border bg-widget-bg shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-5 py-3.5">
        <div>
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent-dark">
            Check your understanding
          </div>
          <div className="text-xs text-muted">
            {hydrated
              ? allDone
                ? `Score: ${correctCount} / ${questions.length}`
                : `Question ${Math.min(answeredCount + 1, questions.length)} of ${questions.length}`
              : `${questions.length} questions`}
          </div>
        </div>
        {answeredCount > 0 && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:bg-foreground/5 hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retake quiz
          </button>
        )}
      </div>

      <div className="divide-y divide-border">
        {questions.map((q, idx) => {
          const chosen = answers[q.id];
          const isAnswered = chosen !== undefined;
          const isCorrect = chosen === q.correctIndex;
          const isActive = idx === activeIndex;

          // Only show answered questions and the single current active question.
          if (!isAnswered && !isActive) return null;

          if (isAnswered) {
            const isExpanded = expandedIds[q.id] ?? isActive;
            return (
              <div key={q.id} className="px-5 py-3.5">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedIds((prev) => ({
                      ...prev,
                      [q.id]: !isExpanded,
                    }))
                  }
                  className="flex w-full items-start justify-between gap-3 text-left"
                >
                  <div className="flex items-start gap-2.5">
                    {isCorrect ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-error"
                        aria-hidden="true"
                      />
                    )}
                    <span className="text-sm font-medium text-foreground">
                      <span className="mr-1.5 font-mono text-xs text-muted">
                        Q{idx + 1}.
                      </span>
                      {q.prompt}
                    </span>
                  </div>
                  <ChevronDown
                    className={`mt-0.5 h-4 w-4 shrink-0 text-muted transition-transform ${
                      isExpanded ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isExpanded && (
                  <div className="mt-3 space-y-2 pl-6.5">
                    <div className="text-xs text-muted">
                      Your answer:{" "}
                      <span
                        className={`font-semibold ${
                          isCorrect ? "text-success" : "text-error"
                        }`}
                      >
                        {q.choices[chosen]}
                      </span>
                      {!isCorrect && (
                        <>
                          {" "}
                          · Correct:{" "}
                          <span className="font-semibold text-success">
                            {q.choices[q.correctIndex]}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="rounded-lg bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-foreground/85">
                      {q.explanation}
                    </p>
                  </div>
                )}
              </div>
            );
          }

          return (
            <div key={q.id} className="p-5">
              <div className="mb-3 text-sm font-semibold text-foreground">
                <span className="mr-1.5 font-mono text-xs text-accent-dark">
                  Q{idx + 1}.
                </span>
                {q.prompt}
              </div>
              <div className="space-y-2">
                {q.choices.map((choice, cIdx) => (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => handleSelect(q.id, cIdx)}
                    className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-border bg-surface/60 px-4 py-2.5 text-left text-sm text-foreground transition-colors hover:border-accent hover:bg-accent/10"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border font-mono text-xs font-semibold text-muted">
                      {String.fromCharCode(65 + cIdx)}
                    </span>
                    <span>{choice}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {allDone && hydrated && (
        <div className="border-t border-border bg-success/5 px-5 py-3.5 text-sm text-foreground/90">
          {correctCount === questions.length
            ? "Clean sweep—every question answered correctly."
            : `You got ${correctCount} of ${questions.length}. Expand any question above to review the explanation, or retake the quiz.`}
        </div>
      )}
    </section>
  );
}
