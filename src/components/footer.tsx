"use client";

import React from "react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[var(--color-rule)] bg-[var(--color-paper)] mt-auto">
      <div className="hm-container py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
          <Link
            href="/"
            className="text-sm font-medium text-[var(--color-ink)] no-underline"
          >
            CV Analyzer
          </Link>
          <p className="text-sm text-muted-ink">
            Uploaded PDFs stay in per-account server folders and are deleted
            with their record.
          </p>
        </div>

        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center gap-6 text-sm text-muted-ink"
        >
          <Link href="/analyze" className="c-link">
            Analyze
          </Link>
          <Link href="/analyses" className="c-link">
            History
          </Link>
          <Link href="/docs" className="c-link">
            Documentation
          </Link>
          <Link href="/login" className="c-link">
            Sign in
          </Link>
        </nav>
      </div>
    </footer>
  );
}
