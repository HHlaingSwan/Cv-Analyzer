"use client";

import React, { useState } from "react";

interface CapabilityPane {
  id: string;
  title: string;
  summary: string;
  panelTitle: string;
  panelMeta: string;
  lines: {
    marker?: "+" | "−";
    left: string;
    right: string;
    tone?: "plus" | "minus" | "cool";
  }[];
  footerNote: string;
}

const CAPABILITIES: CapabilityPane[] = [
  {
    id: "diff",
    title: "Skill and keyword diff",
    summary:
      "Separates requirements present in your PDF from missing terms and vague phrasing.",
    panelTitle: "Posting comparison",
    panelMeta: "Structured JSON schema",
    lines: [
      {
        marker: "+",
        left: "PostgreSQL transactions",
        right: "Matched in work history",
        tone: "plus",
      },
      {
        marker: "+",
        left: "Docker multi-stage builds",
        right: "Matched in skills & projects",
        tone: "plus",
      },
      {
        marker: "−",
        left: "OpenTelemetry tracing",
        right: "Absent from uploaded PDF",
        tone: "minus",
      },
      {
        marker: "−",
        left: "Rate-limiting middleware",
        right: "Absent from uploaded PDF",
        tone: "minus",
      },
    ],
    footerNote:
      "Gemini v1/interactions enforces strict JSON schema validation before saving.",
  },
  {
    id: "byok",
    title: "Browser-only API key",
    summary:
      "Your Gemini or OpenRouter key stays in localStorage and is never written to PostgreSQL.",
    panelTitle: "Credential boundary",
    panelMeta: "Zero server key storage",
    lines: [
      {
        left: "Browser localStorage",
        right: "cv_analyzer_ai_byok_v1",
        tone: "cool",
      },
      {
        left: "Request header",
        right: "X-AI-Api-Key (per POST /api/analyze)",
      },
      {
        left: "Gemini retention flag",
        right: "store: false on v1/interactions",
        tone: "plus",
      },
      {
        left: "Database persistence",
        right: "0 keys stored in users or analyses",
      },
    ],
    footerNote:
      "Clear your key from the browser in one click on the Analyze screen.",
  },
  {
    id: "vault",
    title: "Per-account PDF folders",
    summary:
      "Uploaded resumes sit inside Go os.Root user directories and stream only to their owner.",
    panelTitle: "Storage layout",
    panelMeta: "Go 1.24+ os.Root",
    lines: [
      {
        left: "Upload path",
        right: "uploads/<user-uuid>/<file-uuid>.pdf",
        tone: "cool",
      },
      {
        left: "Read endpoint",
        right: "GET /api/analyses/[id]/file",
      },
      {
        left: "Account limit",
        right: "10 stored records (row-locked)",
      },
      {
        marker: "−",
        left: "DELETE /api/analyses/[id]",
        right: "Removes PostgreSQL row + PDF file",
        tone: "minus",
      },
    ],
    footerNote:
      "Magic-byte (%PDF-) and 3 MB limits are checked before extraction.",
  },
  {
    id: "reader",
    title: "Side-by-side PDF inspection",
    summary:
      "Read every page of the uploaded PDF next to prioritized rewrites and experience fit.",
    panelTitle: "Split report view",
    panelMeta: "/analyze/[id]",
    lines: [
      {
        left: "Left pane",
        right: "Multi-page PDF canvas + download",
      },
      {
        left: "Lead reading",
        right: "Overall score / 100 in mono figures",
        tone: "cool",
      },
      {
        marker: "+",
        left: "Rewrite ledger",
        right: "5 to 7 numbered edits ordered by impact",
        tone: "plus",
      },
      {
        left: "Experience check",
        right: "Relevant years + role scope alignment",
      },
    ],
    footerNote:
      "Container ResizeObserver scales PDF pages cleanly from 375px phones to 1440px desks.",
  },
];

export function FeaturesGrid() {
  const [activeId, setActiveId] = useState<string>(CAPABILITIES[0].id);
  const active =
    CAPABILITIES.find((item) => item.id === activeId) ?? CAPABILITIES[0];

  return (
    <section className="band-deep py-[var(--section-gap-s)]">
      <div className="hm-container space-y-12">
        {/* Split head block: h2 on 1-6, lead on 7-12 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-end">
          <div className="lg:col-span-6">
            <h2>What each check records.</h2>
          </div>
          <div className="lg:col-span-6">
            <p className="lead">
              Every part of the evaluation runs in compiled Go handlers inside
              Next.js&nbsp;16.5, with no external BaaS SDKs.
            </p>
          </div>
        </div>

        {/* Switcher composition: 4 ruled options on 1-5, 1 live instrument panel on 6-12 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div
            className="lg:col-span-5 border-t border-[var(--color-rule)]"
            role="tablist"
            aria-label="Workspace capabilities"
          >
            {CAPABILITIES.map((item) => {
              const selected = item.id === active.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveId(item.id)}
                  className={`w-full text-left py-4 px-3 border-b border-[var(--color-rule)] cursor-pointer transition-colors ${
                    selected
                      ? "bg-[var(--color-paper-2)]"
                      : "hover:bg-[var(--color-paper-2)]/50"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span
                      className={`text-base font-medium ${
                        selected ? "text-person" : "text-[var(--color-ink)]"
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className="measured text-xs text-instrument">
                      {selected ? "open" : ""}
                    </span>
                  </div>
                  <p className="text-sm text-muted-ink mt-1">{item.summary}</p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 min-w-0">
            <div className="panels" role="tabpanel">
              <div className="px-5 py-4 flex items-center justify-between gap-4">
                <span className="text-base font-medium text-[var(--color-ink)]">
                  {active.panelTitle}
                </span>
                <span className="measured text-instrument">
                  {active.panelMeta}
                </span>
              </div>

              {active.lines.map((line, index) => (
                <div
                  key={`${active.id}-${index}`}
                  className={`px-5 py-3.5 grid grid-cols-12 gap-3 items-baseline text-sm ${
                    line.tone === "plus"
                      ? "row-plus"
                      : line.tone === "minus"
                        ? "row-minus"
                        : ""
                  }`}
                >
                  <div className="col-span-12 sm:col-span-5 flex items-baseline gap-2.5">
                    {line.marker && (
                      <span
                        className={`measured shrink-0 ${
                          line.marker === "+" ? "text-ok" : "text-bad"
                        }`}
                      >
                        {line.marker}
                      </span>
                    )}
                    <span className="text-[var(--color-ink)]">{line.left}</span>
                  </div>
                  <div
                    className={`col-span-12 sm:col-span-7 measured ${
                      line.tone === "plus"
                        ? "text-ok"
                        : line.tone === "minus"
                          ? "text-bad"
                          : line.tone === "cool"
                            ? "text-instrument"
                            : "text-lede-ink"
                    }`}
                  >
                    {line.right}
                  </div>
                </div>
              ))}

              <div className="px-5 py-3.5 text-sm text-muted-ink">
                {active.footerNote}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
