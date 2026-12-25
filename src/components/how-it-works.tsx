"use client";

import React from "react";
import Link from "next/link";

const STEPS = [
  {
    num: "1",
    title: "Add your API key once",
    detail:
      "Paste a Google AI Studio key for Gemini or an OpenRouter key. It remains in this browser.",
    spec: "localStorage only",
  },
  {
    num: "2",
    title: "Paste the target posting",
    detail:
      "Include the role title, required stack, and day-to-day responsibilities you want checked.",
    spec: "up to 30,000 chars",
  },
  {
    num: "3",
    title: "Attach a text-based PDF",
    detail:
      "Drop your exported resume PDF. Go extracts text in memory and writes the file to your folder.",
    spec: "3.00 MB max PDF",
  },
  {
    num: "4",
    title: "Read the diff beside your PDF",
    detail:
      "Inspect your score reading, missing keywords, and numbered line edits next to the document.",
    spec: "10 saved slots",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="py-[var(--section-gap-s)] bg-[var(--color-paper)]"
    >
      <div className="hm-container space-y-12">
        <div className="space-y-3">
          <h2>Four steps from PDF to edit list.</h2>
          <p className="lead">
            Each run executes one stateless model call and commits the result in
            a single PostgreSQL transaction.
          </p>
        </div>

        {/* Full-width 12-column ruled <ol> rows */}
        <ol className="list-none p-0 m-0 border-t border-[var(--color-rule)]">
          {STEPS.map((item) => (
            <li
              key={item.num}
              className="py-6 border-b border-[var(--color-rule)] grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline"
            >
              <span className="md:col-span-1 measured text-person">
                {item.num}
              </span>
              <h3 className="md:col-span-4 !text-xl">{item.title}</h3>
              <p className="md:col-span-5 text-sm sm:text-base text-muted-ink">
                {item.detail}
              </p>
              <span className="md:col-span-2 md:text-right measured text-instrument">
                {item.spec}
              </span>
            </li>
          ))}
        </ol>

        {/* Quiet closing action row */}
        <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-base text-lede-ink">
            Have a job posting open? Run your first check in under thirty
            seconds.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/analyze"
              className="c-btn c-btn--primary c-btn--lg"
            >
              Analyze a CV
            </Link>
            <Link href="/docs" className="c-btn c-btn--lg">
              Read setup guide
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
