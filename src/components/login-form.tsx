"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useAuth } from "@/hooks/use-auth";
import { toggleConsoleColourway } from "@/components/header";
import { Eye, EyeOff } from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { login, signup, isLoading, isAuthenticated, user, logout } = useAuth();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const formData = new FormData(event.currentTarget);
    const email = (formData.get("email") as string)?.trim();
    const password = (formData.get("password") as string) ?? "";

    if (!email || !password) {
      setFormError("Enter both your email address and password.");
      return;
    }

    if (mode === "signup" && password.length < 8) {
      setFormError("Password must be at least 8 characters.");
      return;
    }

    try {
      if (mode === "signup") {
        await signup(email, password);
        toast.success("Account created.");
      } else {
        await login(email, password);
        toast.success("Signed in.");
      }
      router.push("/analyze");
      router.refresh();
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Authentication failed.";
      setFormError(msg);
      toast.error(msg);
    }
  }

  async function handleLogout() {
    try {
      await logout();
      toast.success("Signed out.");
      router.push("/");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sign out failed.");
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center">
        <p className="measured text-muted-ink">Checking session…</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-4">
        <div className="panels max-w-md w-full">
          <div className="p-6 space-y-2">
            <h1 className="!text-2xl">Signed in</h1>
            <p className="text-sm text-muted-ink">
              Operator:{" "}
              <span className="measured text-person">{user?.email}</span>
            </p>
          </div>
          <div className="p-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => router.push("/analyze")}
              className="c-btn c-btn--primary c-btn--lg w-full"
            >
              Open analyzer
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="c-btn c-btn--lg w-full"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col justify-between">
      <div className="border-b border-[var(--color-rule)]">
        <div className="hm-container h-16 flex items-center justify-between">
          <Link
            href="/"
            aria-label="CV Analyzer home"
            className="text-base font-medium text-[var(--color-ink)] no-underline"
          >
            CV Analyzer
          </Link>
          <button
            type="button"
            onClick={toggleConsoleColourway}
            aria-label="Switch colourway"
            className="c-btn h-9 min-h-9 px-3"
          >
            Theme
          </button>
        </div>
      </div>

      <main className="hm-container py-14 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-8">
          <div className="space-y-4">
            <h1 className="!text-[var(--text-display-s)]">
              One workspace for ten role diffs.
            </h1>
            <p className="lead">
              Register with your email to store PDF evaluations privately and
              run checks against your own Gemini or OpenRouter API key.
            </p>
          </div>

          <dl className="panels max-w-lg">
            <div className="px-5 py-3.5 grid grid-cols-12 gap-4 items-baseline">
              <dt className="col-span-4 text-sm font-medium text-muted-ink">
                AI key storage
              </dt>
              <dd className="col-span-8 text-sm text-[var(--color-ink)]">
                Browser <span className="measured text-instrument">localStorage</span> only, never PostgreSQL
              </dd>
            </div>
            <div className="px-5 py-3.5 grid grid-cols-12 gap-4 items-baseline">
              <dt className="col-span-4 text-sm font-medium text-muted-ink">
                PDF isolation
              </dt>
              <dd className="col-span-8 measured text-instrument">
                uploads/&lt;user-id&gt;/&lt;file-id&gt;.pdf
              </dd>
            </div>
            <div className="px-5 py-3.5 grid grid-cols-12 gap-4 items-baseline">
              <dt className="col-span-4 text-sm font-medium text-muted-ink">
                Capacity
              </dt>
              <dd className="col-span-8 measured text-[var(--color-ink)]">
                10&nbsp;records · 3&nbsp;MB max PDF
              </dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-6 max-w-md w-full lg:ml-auto">
          <div className="panels">
            {/* Flush 1px-seam tab row (modeled directly on Console version tabs) */}
            <div
              className="grid grid-cols-2 gap-[var(--rule-hair)] bg-[var(--color-rule)]"
              role="tablist"
              aria-label="Account access"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                onClick={() => {
                  setMode("login");
                  setFormError(null);
                }}
                className={`h-11 text-sm font-medium cursor-pointer ${
                  mode === "login"
                    ? "cell-cool"
                    : "bg-[var(--color-paper-2)] text-muted-ink hover:text-[var(--color-ink)]"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                onClick={() => {
                  setMode("signup");
                  setFormError(null);
                }}
                className={`h-11 text-sm font-medium cursor-pointer ${
                  mode === "signup"
                    ? "cell-cool"
                    : "bg-[var(--color-paper-2)] text-muted-ink hover:text-[var(--color-ink)]"
                }`}
              >
                Create account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-7 space-y-5" noValidate>
              <div className="space-y-1">
                <h2 className="!text-2xl">
                  {mode === "login" ? "Sign in to workspace" : "Create account"}
                </h2>
                <p className="text-sm text-muted-ink">
                  {mode === "login"
                    ? "Use the email and password registered for your vault."
                    : "Choose a password of at least 8 characters."}
                </p>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="row-minus rounded-[var(--radius-pill)] border border-[var(--color-rule)] px-3.5 py-2.5 text-sm text-bad"
                >
                  {formError}
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-muted-ink"
                >
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  required
                  className="c-input"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-muted-ink"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    placeholder={
                      mode === "signup"
                        ? "8 characters minimum"
                        : "Your password"
                    }
                    minLength={mode === "signup" ? 8 : undefined}
                    required
                    className="c-input pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 inline-flex items-center justify-center rounded text-muted-ink hover:text-[var(--color-ink)] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="c-btn c-btn--primary c-btn--lg w-full"
              >
                {isLoading
                  ? "Working…"
                  : mode === "login"
                    ? "Sign in"
                    : "Create account"}
              </button>
            </form>
          </div>
        </div>
      </main>

      <div className="border-t border-[var(--color-rule)]">
        <div className="hm-container h-14 flex items-center justify-between text-sm text-muted-ink">
          <span>Session cookie: HttpOnly, 7 days</span>
          <Link href="/docs" className="c-link">
            Read setup guide
          </Link>
        </div>
      </div>
    </div>
  );
}
