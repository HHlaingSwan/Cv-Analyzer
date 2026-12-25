"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Header } from "@/components/header";
import { useAuth } from "@/hooks/use-auth";

interface AnalysisSummary {
  id: string;
  job_title: string;
  job_description: string;
  overall_score: number;
  created_at: string;
}

export default function AnalysesPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();
  const [analyses, setAnalyses] = useState<AnalysisSummary[]>([]);
  const [maxLimit, setMaxLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, isLoading, router]);

  useEffect(() => {
    if (!isAuthenticated) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/analyses", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const data = (await res.json().catch(() => ({}))) as {
          analyses?: AnalysisSummary[];
          maxLimit?: number;
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || "Failed to load analyses.");
        }
        if (!cancelled) {
          setAnalyses(data.analyses ?? []);
          if (typeof data.maxLimit === "number") {
            setMaxLimit(data.maxLimit);
          }
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error instanceof Error ? error.message : "Failed to load analyses.",
          );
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
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return null;
  }

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Delete “${title}” and its stored PDF file?`)) return;

    setDeletingId(id);
    try {
      const res = await fetch(`/api/analyses/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete analysis.");
      }
      toast.success("Record and PDF deleted.");
      setAnalyses((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete analysis.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toISOString().slice(0, 10);
  };

  const scoreToneClass = (score: number) => {
    if (score >= 75) return "text-ok";
    if (score >= 50) return "text-person";
    return "text-bad";
  };

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = normalizedQuery
    ? analyses.filter(
        (a) =>
          a.job_title.toLowerCase().includes(normalizedQuery) ||
          a.job_description.toLowerCase().includes(normalizedQuery),
      )
    : analyses;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 hm-container py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--color-rule)]">
          <div className="space-y-2">
            <h1 className="!text-[var(--text-section)]">Saved evaluations</h1>
            <p className="text-sm text-muted-ink">
              Up to {maxLimit} records per account. Deleting a row removes its
              PDF from disk.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <span className="measured text-instrument">
              {String(analyses.length).padStart(2, "0")} /{" "}
              {String(maxLimit).padStart(2, "0")} slots
            </span>
            <Link href="/analyze" className="c-btn c-btn--primary">
              New evaluation
            </Link>
          </div>
        </div>

        {!loading && analyses.length > 0 && (
          <div className="max-w-xs">
            <label htmlFor="history-filter" className="sr-only">
              Filter saved evaluations
            </label>
            <input
              id="history-filter"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by role or keyword…"
              className="c-input !min-h-10 !text-sm"
            />
          </div>
        )}

        {loading ? (
          <div className="py-16">
            <p className="measured text-muted-ink">Loading records…</p>
          </div>
        ) : analyses.length === 0 ? (
          <div className="panels max-w-lg">
            <div className="p-7 space-y-4">
              <h2 className="!text-xl">No evaluations recorded</h2>
              <p className="text-sm text-muted-ink">
                Run your first check against a job posting to store the diff and
                PDF preview here.
              </p>
              <div>
                <Link href="/analyze" className="c-btn c-btn--primary">
                  Analyze a CV
                </Link>
              </div>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-muted-ink py-8">
            No records match “{query}”.
          </p>
        ) : (
          /* Full-width ruled table: sentence-case heads, horizontal rules only */
          <div className="w-full">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--color-rule-2)] text-sm text-muted-ink">
                  <th className="py-3 pr-4 font-medium whitespace-nowrap">
                    Role
                  </th>
                  <th className="hidden md:table-cell py-3 px-4 font-medium whitespace-nowrap">
                    Posting excerpt
                  </th>
                  <th className="hidden sm:table-cell py-3 px-4 font-medium whitespace-nowrap">
                    Recorded
                  </th>
                  <th className="py-3 px-4 font-medium whitespace-nowrap text-right">
                    Score
                  </th>
                  <th className="py-3 pl-4 font-medium whitespace-nowrap text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((analysis) => (
                  <tr
                    key={analysis.id}
                    className="border-b border-[var(--color-rule)] hover:bg-[var(--color-paper-2)] transition-colors"
                  >
                    <td className="py-4 pr-4 align-middle max-w-56 sm:max-w-xs">
                      <Link
                        href={`/analyze/${analysis.id}`}
                        className="font-medium text-[var(--color-ink)] c-link block truncate"
                      >
                        {analysis.job_title}
                      </Link>
                      <span className="sm:hidden measured text-xs text-muted-ink block mt-0.5">
                        {formatDate(analysis.created_at)}
                      </span>
                    </td>

                    <td className="hidden md:table-cell py-4 px-4 align-middle max-w-md">
                      <p className="text-sm text-muted-ink truncate">
                        {analysis.job_description}
                      </p>
                    </td>

                    <td className="hidden sm:table-cell py-4 px-4 align-middle whitespace-nowrap">
                      <time
                        dateTime={analysis.created_at}
                        className="measured text-instrument"
                      >
                        {formatDate(analysis.created_at)}
                      </time>
                    </td>

                    <td className="py-4 px-4 align-middle whitespace-nowrap text-right">
                      <span
                        className={`measured ${scoreToneClass(
                          analysis.overall_score,
                        )}`}
                      >
                        {analysis.overall_score} / 100
                      </span>
                    </td>

                    <td className="py-4 pl-4 align-middle whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/analyze/${analysis.id}`}
                          className="c-btn h-9 min-h-9 px-3"
                        >
                          Open
                        </Link>
                        <button
                          type="button"
                          disabled={deletingId === analysis.id}
                          onClick={() =>
                            handleDelete(analysis.id, analysis.job_title)
                          }
                          aria-label={`Delete evaluation for ${analysis.job_title}`}
                          className="c-btn h-9 min-h-9 px-3"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
