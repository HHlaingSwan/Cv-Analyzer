"use client";

import React, { useEffect, useState } from "react";

interface AnalysisProgressProps {
  isAnalyzing: boolean;
}

const STEPS = [
  { id: "1", label: "Extract plain text from uploaded PDF in Go" },
  { id: "2", label: "Compare resume evidence against job posting" },
  { id: "3", label: "Validate JSON schema and commit record" },
];

export function AnalysisProgress({ isAnalyzing }: AnalysisProgressProps) {
  const [stepProgress, setStepProgress] = useState(0);
  const currentStep = isAnalyzing ? stepProgress : 0;

  useEffect(() => {
    if (!isAnalyzing) {
      return;
    }

    const t0 = window.setTimeout(() => setStepProgress(0), 0);
    const t1 = window.setTimeout(() => setStepProgress(1), 1800);
    const t2 = window.setTimeout(() => setStepProgress(2), 4800);

    return () => {
      window.clearTimeout(t0);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isAnalyzing]);

  if (!isAnalyzing) return null;

  return (
    <div
      className="min-h-[70vh] flex flex-col items-center justify-center py-16 px-4"
      role="status"
      aria-live="polite"
    >
      <div className="panels w-full max-w-lg">
        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <h2 className="!text-lg">Running evaluation</h2>
          <span className="measured text-person">in progress…</span>
        </div>

        {STEPS.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;

          return (
            <div
              key={step.id}
              className={`px-5 py-3.5 grid grid-cols-12 gap-3 items-baseline text-sm ${
                isCompleted ? "row-plus" : isCurrent ? "" : "cell-deep"
              }`}
            >
              <span className="col-span-1 measured text-muted-ink">
                {step.id}
              </span>
              <span
                className={`col-span-8 ${
                  isCompleted || isCurrent
                    ? "text-[var(--color-ink)]"
                    : "text-muted-ink"
                }`}
              >
                {step.label}
              </span>
              <span
                className={`col-span-3 text-right measured ${
                  isCompleted
                    ? "text-ok"
                    : isCurrent
                      ? "text-person"
                      : "text-muted-ink"
                }`}
              >
                {isCompleted ? "done" : isCurrent ? "active" : "queued"}
              </span>
            </div>
          );
        })}

        <div className="px-5 py-3 text-xs text-muted-ink">
          Wait time depends on your selected model, usually 5 to 20 seconds.
        </div>
      </div>
    </div>
  );
}
