"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export function toggleConsoleColourway() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const current = root.getAttribute("data-colourway") || "graphite";
  const next = current === "paper" ? "graphite" : "paper";
  root.setAttribute("data-colourway", next);
  try {
    window.localStorage.setItem("cv_console_colourway", next);
  } catch {
    // ignore storage errors
  }
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    try {
      await logout();
      setMobileOpen(false);
      toast.success("Signed out.");
      router.push("/");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sign out failed.");
    }
  }

  const linkClass = (href: string) =>
    `text-sm transition-colors ${
      pathname === href
        ? "text-[var(--color-ink)]"
        : "text-muted-ink hover:text-[var(--color-ink)]"
    }`;

  return (
    <header className="sticky top-0 z-[var(--z-sticky-nav)] w-full border-b border-[var(--color-rule)] bg-[var(--color-paper)]">
      <div className="hm-container">
        <div className="flex items-center justify-between h-16 gap-6">
          <div className="flex items-center gap-8 min-w-0">
            <Link
              href="/"
              aria-label="CV Analyzer home"
              className="text-base font-medium tracking-[-0.02em] text-[var(--color-ink)] no-underline shrink-0"
            >
              CV Analyzer
            </Link>

            <nav
              aria-label="Primary"
              className="hidden md:flex items-center gap-6"
            >
              {isAuthenticated && (
                <>
                  <Link href="/analyze" className={linkClass("/analyze")}>
                    Analyze
                  </Link>
                  <Link href="/analyses" className={linkClass("/analyses")}>
                    History
                  </Link>
                </>
              )}
              <Link href="/docs" className={linkClass("/docs")}>
                Documentation
              </Link>
            </nav>
          </div>

          {/* Right edge actions */}
          <div className="hidden md:flex items-center gap-3">
            <button
              type="button"
              onClick={toggleConsoleColourway}
              aria-label="Switch between graphite and paper colourway"
              className="c-btn h-9 min-h-9 px-3"
            >
              <span>Theme</span>
            </button>

            {isLoading ? (
              <span
                className="measured text-muted-ink px-2"
                aria-hidden="true"
              >
                …
              </span>
            ) : isAuthenticated ? (
              <>
                <span className="measured text-person max-w-48 truncate px-2">
                  {user?.email}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="c-btn h-9 min-h-9 px-3.5"
                >
                  Sign out
                </button>
              </>
            ) : (
              <Link href="/login" className="c-btn h-9 min-h-9 px-4">
                Sign in
              </Link>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleConsoleColourway}
              aria-label="Switch colourway"
              className="c-btn h-10 min-h-10 px-3"
            >
              Theme
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={
                mobileOpen ? "Close navigation menu" : "Open navigation menu"
              }
              className="c-btn h-10 min-h-10 w-10 px-0"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[var(--color-rule)] py-4 flex flex-col gap-3"
          >
            {isAuthenticated ? (
              <>
                {user?.email && (
                  <p className="measured text-person truncate">{user.email}</p>
                )}
                <Link
                  href="/analyze"
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-sm text-[var(--color-ink)] no-underline"
                >
                  Analyze
                </Link>
                <Link
                  href="/analyses"
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-sm text-[var(--color-ink)] no-underline"
                >
                  History
                </Link>
                <Link
                  href="/docs"
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-sm text-[var(--color-ink)] no-underline"
                >
                  Documentation
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="c-btn w-full mt-1"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/docs"
                  onClick={() => setMobileOpen(false)}
                  className="py-1.5 text-sm text-[var(--color-ink)] no-underline"
                >
                  Documentation
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="c-btn c-btn--primary w-full"
                >
                  Sign in
                </Link>
              </>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
