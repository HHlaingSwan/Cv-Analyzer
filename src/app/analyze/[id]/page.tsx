"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Document, Page, pdfjs } from "react-pdf";
import { Header } from "@/components/header";
import { useAuth } from "@/hooks/use-auth";
import type { AnalysisResult } from "@/lib/ai/openrouter";

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface AnalysisRecord {
  id: string;
  job_title: string;
  job_description: string;
  cv_file_url: string;
  analysis_result: AnalysisResult;
  overall_score: number;
  created_at: string;
}

export default function AnalysisDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  const [analysis, setAnalysis] = useState<AnalysisRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [numPages, setNumPages] = useState<number>(1);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [diffTab, setDiffTab] = useState<"skills" | "keywords">("skills");

  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const [previewWidth, setPreviewWidth] = useState<number>(500);

  const analysisId = params.id as string;

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, isLoading, router]);

  useEffect(() => {
    if (!isAuthenticated || !analysisId) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/analyses/${analysisId}`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const data = (await res.json().catch(() => ({}))) as {
          analysis?: AnalysisRecord;
          error?: string;
        };
        if (!res.ok || !data.analysis) {
          throw new Error(data.error || "Failed to load evaluation.");
        }
        if (!cancelled) {
          setAnalysis(data.analysis);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Failed to load evaluation.",
          );
          router.push("/analyses");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [analysisId, isAuthenticated, router]);

  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const measured = Math.floor(el.clientWidth);
      if (measured > 0) {
        setPreviewWidth(Math.max(220, measured - 2));
      }
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, [loading, analysis]);

  const cvFileUrl = analysis?.cv_file_url ?? "";
  const pdfFileSource = useMemo(() => {
    if (!cvFileUrl) return null;
    return {
      url: cvFileUrl,
      withCredentials: true,
    };
  }, [cvFileUrl]);

  const handleDelete = async () => {
    if (
      !analysis ||
      !window.confirm(`Delete “${analysis.job_title}” and its stored PDF?`)
    ) {
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch(`/api/analyses/${analysis.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete evaluation.");
      }
      toast.success("Evaluation deleted.");
      router.push("/analyses");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete evaluation.",
      );
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <p className="measured text-muted-ink">Loading record…</p>
        </div>
      </div>
    );
  }

  const result = analysis?.analysis_result;

  if (!analysis || !result) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center p-4">
          <p className="text-muted-ink">Evaluation record not found.</p>
        </div>
      </div>
    );
  }

  const activeMatched =
    diffTab === "skills" ? result.skills.matched : result.keywords.matched;
  const activeMissing =
    diffTab === "skills" ? result.skills.missing : result.keywords.missing;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      {/* Record Action Bar */}
      <div className="border-b border-[var(--color-rule)] bg-[var(--color-paper)]">
        <div className="hm-container py-5 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <Link
              href="/analyses"
              className="text-xs text-muted-ink c-link inline-block"
            >
              Back to saved evaluations
            </Link>
            <h1 className="!text-2xl sm:!text-3xl truncate">
              {analysis.job_title}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {analysis.cv_file_url && (
              <a
                href={`${analysis.cv_file_url}?download=1`}
                className="c-btn h-10 min-h-10 px-3.5"
              >
                Download PDF
              </a>
            )}
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="c-btn h-10 min-h-10 px-3.5"
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      {/* Split Workspace */}
      <main className="flex-1 hm-container py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 5 columns: Sticky PDF Document Panel */}
          <div className="lg:col-span-5 lg:sticky lg:top-20 min-w-0">
            <div className="panels">
              <div className="px-4 py-3 flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[var(--color-ink)]">
                  Uploaded PDF
                </span>
                {numPages > 1 ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={pageNumber <= 1}
                      onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                      aria-label="Previous PDF page"
                      className="c-btn h-7 min-h-7 px-2 text-xs"
                    >
                      Prev
                    </button>
                    <span className="measured text-instrument">
                      {pageNumber} / {numPages}
                    </span>
                    <button
                      type="button"
                      disabled={pageNumber >= numPages}
                      onClick={() =>
                        setPageNumber((p) => Math.min(numPages, p + 1))
                      }
                      aria-label="Next PDF page"
                      className="c-btn h-7 min-h-7 px-2 text-xs"
                    >
                      Next
                    </button>
                  </div>
                ) : (
                  <span className="measured text-muted-ink">Page 1</span>
                )}
              </div>

              <div className="p-3 cell-deep">
                <div
                  ref={previewContainerRef}
                  className="w-full rounded-[var(--radius-pill)] border border-[var(--color-rule)] pdf-sheet overflow-hidden flex items-center justify-center min-h-80"
                >
                  {pdfFileSource ? (
                    pdfError ? (
                      <div className="p-8 text-center text-sm text-muted-ink">
                        {pdfError}
                      </div>
                    ) : (
                      <Document
                        file={pdfFileSource}
                        onLoadSuccess={({ numPages: loadedPages }) => {
                          setPdfError(null);
                          setNumPages(loadedPages || 1);
                          setPageNumber(1);
                        }}
                        onLoadError={() =>
                          setPdfError("Could not render PDF preview.")
                        }
                        loading={
                          <div className="py-20">
                            <p className="measured text-muted-ink">
                              Rendering PDF…
                            </p>
                          </div>
                        }
                      >
                        <Page
                          pageNumber={pageNumber}
                          width={previewWidth}
                          renderTextLayer={false}
                          renderAnnotationLayer={false}
                        />
                      </Document>
                    )
                  ) : (
                    <div className="p-8 text-center text-sm text-muted-ink">
                      PDF preview unavailable.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right 7 columns: Console Reading & Diff Panels */}
          <div className="lg:col-span-7 space-y-8 min-w-0">
            {/* 1. Primary Instrument Reading Panel */}
            <section aria-label="Overall reading" className="panels">
              <div className="p-6 space-y-4">
                <p className="text-xs font-medium text-muted-ink">
                  Overall match reading
                </p>
                <div className="flex items-baseline gap-3">
                  <span className="reading">{result.overall_score}</span>
                  <span className="measured text-muted-ink">/ 100</span>
                </div>
                <p className="text-base text-lede-ink leading-relaxed">
                  {result.summary}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-[var(--rule-hair)] bg-[var(--color-rule)]">
                <div className="px-5 py-3.5 space-y-1">
                  <p className="text-xs text-muted-ink">Skills coverage</p>
                  <p className="measured text-instrument">
                    {result.skills.score}%
                  </p>
                </div>
                <div className="px-5 py-3.5 space-y-1">
                  <p className="text-xs text-muted-ink">Relevant years</p>
                  <p className="measured text-[var(--color-ink)]">
                    {result.experience.years}&nbsp;yr
                  </p>
                </div>
                <div className="px-5 py-3.5 space-y-1">
                  <p className="text-xs text-muted-ink">Recorded</p>
                  <p className="measured text-person">
                    {new Date(analysis.created_at).toISOString().slice(0, 10)}
                  </p>
                </div>
              </div>
            </section>

            {/* 2. Skills & Keyword Diff Table Panel */}
            <section aria-label="Skills and keywords diff" className="panels">
              <div
                className="grid grid-cols-2 gap-[var(--rule-hair)] bg-[var(--color-rule)]"
                role="tablist"
                aria-label="Diff category"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={diffTab === "skills"}
                  onClick={() => setDiffTab("skills")}
                  className={`h-11 px-4 text-sm font-medium whitespace-nowrap cursor-pointer ${
                    diffTab === "skills"
                      ? "cell-cool"
                      : "bg-[var(--color-paper-2)] text-muted-ink hover:text-[var(--color-ink)]"
                  }`}
                >
                  Skills diff
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={diffTab === "keywords"}
                  onClick={() => setDiffTab("keywords")}
                  className={`h-11 px-4 text-sm font-medium whitespace-nowrap cursor-pointer ${
                    diffTab === "keywords"
                      ? "cell-cool"
                      : "bg-[var(--color-paper-2)] text-muted-ink hover:text-[var(--color-ink)]"
                  }`}
                >
                  Keyword diff
                </button>
              </div>

              {activeMissing.map((term, idx) => (
                <div
                  key={`miss-${term}-${idx}`}
                  className="px-5 py-3 row-minus grid grid-cols-12 gap-3 items-baseline text-sm"
                >
                  <span className="col-span-1 measured text-bad">−</span>
                  <span className="col-span-7 text-[var(--color-ink)]">
                    {term}
                  </span>
                  <span className="col-span-4 text-right measured text-bad">
                    missing
                  </span>
                </div>
              ))}

              {activeMatched.map((term, idx) => (
                <div
                  key={`match-${term}-${idx}`}
                  className="px-5 py-3 row-plus grid grid-cols-12 gap-3 items-baseline text-sm"
                >
                  <span className="col-span-1 measured text-ok">+</span>
                  <span className="col-span-7 text-[var(--color-ink)]">
                    {term}
                  </span>
                  <span className="col-span-4 text-right measured text-ok">
                    present
                  </span>
                </div>
              ))}

              {activeMatched.length === 0 && activeMissing.length === 0 && (
                <div className="px-5 py-4 text-sm text-muted-ink">
                  No terms returned for this section.
                </div>
              )}
            </section>

            {/* 3. Experience & Strengths / Weaknesses Seam Panel */}
            <section aria-label="Experience and findings" className="panels">
              <div className="p-6 space-y-2.5">
                <h2 className="!text-xl">Experience alignment</h2>
                <p className="text-sm text-[var(--color-ink)] leading-relaxed">
                  {result.experience.relevance}
                </p>
                <p className="text-sm text-muted-ink leading-relaxed">
                  {result.experience.alignment}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-[var(--rule-hair)] bg-[var(--color-rule)]">
                <div className="p-6 space-y-3">
                  <h3 className="!text-base">Strengths</h3>
                  <ul className="list-none p-0 m-0 space-y-2.5 text-sm">
                    {result.strengths.map((item, idx) => (
                      <li key={idx} className="flex items-baseline gap-2.5">
                        <span className="measured text-ok shrink-0">+</span>
                        <span className="text-lede-ink">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-6 space-y-3">
                  <h3 className="!text-base">Gaps to address</h3>
                  <ul className="list-none p-0 m-0 space-y-2.5 text-sm">
                    {result.weaknesses.map((item, idx) => (
                      <li key={idx} className="flex items-baseline gap-2.5">
                        <span className="measured text-bad shrink-0">−</span>
                        <span className="text-lede-ink">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* 4. Numbered Rewrite Ledger */}
            <section aria-label="Recommended edits" className="panels">
              <div className="px-5 py-4 flex items-center justify-between">
                <h2 className="!text-xl">Recommended line edits</h2>
                <span className="measured text-muted-ink">
                  {result.recommendations.length} items
                </span>
              </div>

              {result.recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className="px-5 py-4 grid grid-cols-12 gap-3 items-baseline text-sm"
                >
                  <span className="col-span-2 sm:col-span-1 measured text-person">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <p className="col-span-10 sm:col-span-11 text-[var(--color-ink)] leading-relaxed">
                    {rec}
                  </p>
                </div>
              ))}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
