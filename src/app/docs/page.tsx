"use client";

import React from "react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";

export default function DocsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 hm-container py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left sticky index */}
          <aside className="lg:col-span-3 lg:sticky lg:top-24 space-y-3">
            <p className="text-sm font-medium text-[var(--color-ink)]">
              Reference
            </p>
            <nav
              aria-label="Documentation sections"
              className="flex flex-col gap-2 text-sm text-muted-ink border-t border-[var(--color-rule)] pt-3"
            >
              <a href="#quickstart" className="c-link">
                Quick start
              </a>
              <a href="#byok" className="c-link">
                API key boundary
              </a>
              <a href="#storage" className="c-link">
                PDF folders &amp; limits
              </a>
              <a href="#troubleshooting" className="c-link">
                Troubleshooting
              </a>
            </nav>
          </aside>

          {/* Right reference body */}
          <div className="lg:col-span-9 space-y-14">
            <div className="space-y-3 pb-8 border-b border-[var(--color-rule)]">
              <h1 className="!text-[var(--text-section)]">Documentation</h1>
              <p className="lead">
                How sessions, browser-stored AI keys, and Go{" "}
                <span className="measured text-instrument">os.Root</span> PDF
                folders work in CV Analyzer.
              </p>
            </div>

            <section id="quickstart" className="space-y-5 scroll-mt-24">
              <h2 className="!text-2xl">Quick start</h2>
              <ol className="list-none p-0 m-0 border-t border-[var(--color-rule)]">
                {[
                  {
                    n: "1",
                    head: "Register an account",
                    body: "Sign up with your email and an 8+ character password. Sessions use signed HttpOnly cookies verified by native Go handlers.",
                  },
                  {
                    n: "2",
                    head: "Add a Gemini or OpenRouter key",
                    body: "Open Analyze, click Configure, and paste a Google AI Studio key (default model gemini-helium) or an OpenRouter key.",
                  },
                  {
                    n: "3",
                    head: "Attach a text-based PDF",
                    body: "Drop any selectable-text PDF resume up to 3 MB alongside the target job title and posting.",
                  },
                  {
                    n: "4",
                    head: "Inspect the diff record",
                    body: "Read your match score, missing terms, and line edits beside the multi-page PDF preview.",
                  },
                ].map((step) => (
                  <li
                    key={step.n}
                    className="py-4 border-b border-[var(--color-rule)] grid grid-cols-12 gap-4 items-baseline text-sm"
                  >
                    <span className="col-span-1 measured text-person">
                      {step.n}
                    </span>
                    <span className="col-span-11 sm:col-span-4 font-medium text-[var(--color-ink)]">
                      {step.head}
                    </span>
                    <span className="col-span-12 sm:col-span-7 text-muted-ink">
                      {step.body}
                    </span>
                  </li>
                ))}
              </ol>
            </section>

            <section id="byok" className="space-y-4 scroll-mt-24">
              <h2 className="!text-2xl">API key boundary</h2>
              <p className="text-base text-muted-ink leading-relaxed">
                CV Analyzer does not store AI credentials in PostgreSQL. Your
                key stays in your browser&apos;s{" "}
                <span className="measured text-instrument">localStorage</span>{" "}
                and travels only on the{" "}
                <span className="measured text-instrument">
                  POST /api/analyze
                </span>{" "}
                request header. Gemini requests call{" "}
                <span className="measured text-instrument">
                  v1/interactions
                </span>{" "}
                with{" "}
                <span className="measured text-instrument">store: false</span>.
              </p>
            </section>

            <section id="storage" className="space-y-5 scroll-mt-24">
              <h2 className="!text-2xl">PDF folders and limits</h2>
              <dl className="panels">
                <div className="px-5 py-4 grid grid-cols-12 gap-4 items-baseline text-sm">
                  <dt className="col-span-12 sm:col-span-4 font-medium text-muted-ink">
                    Disk path
                  </dt>
                  <dd className="col-span-12 sm:col-span-8 measured text-instrument">
                    uploads/&lt;user-uuid&gt;/&lt;file-uuid&gt;.pdf
                  </dd>
                </div>
                <div className="px-5 py-4 grid grid-cols-12 gap-4 items-baseline text-sm">
                  <dt className="col-span-12 sm:col-span-4 font-medium text-muted-ink">
                    Traversal guard
                  </dt>
                  <dd className="col-span-12 sm:col-span-8 text-[var(--color-ink)]">
                    Scoped through Go 1.24+{" "}
                    <span className="measured text-instrument">
                      os.OpenRoot
                    </span>{" "}
                    and UUID validation
                  </dd>
                </div>
                <div className="px-5 py-4 grid grid-cols-12 gap-4 items-baseline text-sm">
                  <dt className="col-span-12 sm:col-span-4 font-medium text-muted-ink">
                    Account quota
                  </dt>
                  <dd className="col-span-12 sm:col-span-8 text-[var(--color-ink)]">
                    <span className="measured">10</span> saved records per
                    account; deleting a record removes both the DB row and PDF
                  </dd>
                </div>
              </dl>
            </section>

            <section id="troubleshooting" className="space-y-5 scroll-mt-24">
              <h2 className="!text-2xl">Troubleshooting</h2>
              <div className="panels">
                <div className="p-5 space-y-1 text-sm">
                  <p className="font-medium text-[var(--color-ink)]">
                    “We could not read text from this PDF”
                  </p>
                  <p className="text-muted-ink">
                    Export your resume directly from Word, Google Docs, Figma,
                    or LaTeX as a text PDF rather than uploading a scanned
                    image.
                  </p>
                </div>
                <div className="p-5 space-y-1 text-sm">
                  <p className="font-medium text-[var(--color-ink)]">
                    API key rejected or rate-limited
                  </p>
                  <p className="text-muted-ink">
                    Confirm the selected provider tab matches your pasted key
                    and check remaining quota in Google AI Studio or OpenRouter.
                  </p>
                </div>
                <div className="p-5 space-y-1 text-sm">
                  <p className="font-medium text-[var(--color-ink)]">
                    History limit reached (10 / 10)
                  </p>
                  <p className="text-muted-ink">
                    Open History and delete an older evaluation row to free a
                    vault slot.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
