"use client";

import React from "react";
import Link from "next/link";
import { UserTypeToggle } from "@/components/user-type-toggle";

interface HeroSectionProps {
  userType: "recruiter" | "jobseeker";
  onUserTypeChange: (type: "recruiter" | "jobseeker") => void;
}

export function HeroSection({
  userType,
  onUserTypeChange,
}: HeroSectionProps) {
  const isJobSeeker = userType === "jobseeker";

  const rows = isJobSeeker
    ? [
        {
          idx: "1",
          item: "Go HTTP & concurrency",
          before: "",
          after: "3 yrs production net/http & pgx",
          state: "matched" as const,
        },
        {
          idx: "2",
          item: "PostgreSQL query tuning",
          before: "Worked with SQL databases",
          after: "Cut p95 query time 40% via composite indexes",
          state: "rewrite" as const,
        },
        {
          idx: "3",
          item: "gRPC service contracts",
          before: "Not mentioned in PDF",
          after: "Add protobuf / gRPC work if applicable",
          state: "missing" as const,
        },
        {
          idx: "4",
          item: "Containerized builds",
          before: "",
          after: "Multi-stage Docker builds in CI",
          state: "matched" as const,
        },
      ]
    : [
        {
          idx: "1",
          item: "Core backend language",
          before: "",
          after: "Go 1.24+, 4 yrs direct ownership",
          state: "matched" as const,
        },
        {
          idx: "2",
          item: "Transactional SQL depth",
          before: "",
          after: "Explicit row locking & migration history",
          state: "matched" as const,
        },
        {
          idx: "3",
          item: "Distributed tracing",
          before: "No OpenTelemetry evidence",
          after: "Probe observability tooling in screen",
          state: "missing" as const,
        },
        {
          idx: "4",
          item: "API boundary security",
          before: "Generic auth bullet",
          after: "Verify JWT rotation & path scoping",
          state: "rewrite" as const,
        },
      ];

  return (
    <section className="border-b border-[var(--color-rule)] py-14 lg:py-20">
      <div className="hm-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left 5 columns: Headline (<= 7 words), one sentence, primary & quiet secondary actions */}
        <div className="lg:col-span-5 space-y-6">
          <h1>
            {isJobSeeker
              ? "Where does your CV miss the role?"
              : "Check every resume against the role."}
          </h1>

          <p className="lead">
            {isJobSeeker
              ? "Compare your PDF resume against a job posting to inspect matched skills, missing terms, and concrete line edits."
              : "Evaluate candidate PDFs against your job requirements with structured skill diffs and side-by-side preview."}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/analyze"
              className="c-btn c-btn--primary c-btn--lg"
            >
              Analyze a CV
            </Link>
            <a href="#how-it-works" className="c-btn c-btn--lg">
              See the steps
            </a>
          </div>

          <p className="text-sm text-muted-ink">
            Runs on your own Gemini or OpenRouter API key. Text PDFs up to
            3&nbsp;MB.
          </p>
        </div>

        {/* Right 7 columns: Signature Console 1px-seam Role Diff Panel */}
        <div className="lg:col-span-7 min-w-0">
          <div className="panels">
            {/* Panel header */}
            <div className="px-5 py-4 flex items-center justify-between gap-4">
              <span className="text-base font-medium text-[var(--color-ink)] truncate">
                Backend engineer, Go &amp; PostgreSQL
              </span>
              <span className="text-xs text-muted-ink shrink-0">
                Example diff record
              </span>
            </div>

            {/* Flush 2-tab perspective switcher */}
            <UserTypeToggle
              userType={userType}
              onUserTypeChange={onUserTypeChange}
            />

            {/* Column heads */}
            <div className="px-5 py-2.5 grid grid-cols-12 gap-3 text-xs font-medium text-muted-ink">
              <span className="col-span-5">Requirement</span>
              <span className="col-span-7">Resume finding</span>
            </div>

            {/* Ruled requirement & diff rows */}
            {rows.map((row) => (
              <div
                key={row.idx}
                className={`px-5 py-3.5 grid grid-cols-12 gap-3 items-baseline text-sm ${
                  row.state === "rewrite"
                    ? "row-plus"
                    : row.state === "missing"
                      ? "row-minus"
                      : ""
                }`}
              >
                <div className="col-span-12 sm:col-span-5 flex items-baseline gap-2.5 min-w-0">
                  <span className="measured text-muted-ink shrink-0">
                    {row.idx}
                  </span>
                  <span className="text-[var(--color-ink)] truncate">
                    {row.item}
                  </span>
                </div>

                <div className="col-span-12 sm:col-span-7 measured min-w-0">
                  {row.before ? (
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <span className="text-bad line-through">{row.before}</span>
                      <span className={row.state === "missing" ? "text-bad" : "text-ok"}>
                        {row.after}
                      </span>
                    </div>
                  ) : (
                    <span className="text-lede-ink">{row.after}</span>
                  )}
                </div>
              </div>
            ))}

            {/* Instrument metadata seam */}
            <div className="grid grid-cols-3 gap-[var(--rule-hair)] bg-[var(--color-rule)]">
              <div className="px-5 py-3 space-y-1">
                <p className="text-xs text-muted-ink">Operator</p>
                <p className="text-sm text-person truncate">
                  {isJobSeeker ? "Applicant" : "Hiring lead"}
                </p>
              </div>
              <div className="px-5 py-3 space-y-1">
                <p className="text-xs text-muted-ink">Model</p>
                <p className="measured text-instrument truncate">
                  gemini-helium
                </p>
              </div>
              <div className="px-5 py-3 space-y-1">
                <p className="text-xs text-muted-ink">Vault slot</p>
                <p className="measured text-[var(--color-ink)]">01 / 10</p>
              </div>
            </div>

            {/* Summary note */}
            <div className="px-5 py-3.5 space-y-1">
              <p className="text-xs text-muted-ink">Note</p>
              <p className="text-sm text-[var(--color-ink)]">
                {isJobSeeker
                  ? "“Quantify SQL indexing impact and surface transport protocols explicitly.”"
                  : "“Strong core Go and database fit; verify production tracing depth in interview.”"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
