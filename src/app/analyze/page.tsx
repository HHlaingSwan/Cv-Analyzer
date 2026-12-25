"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Eye, EyeOff, X } from "lucide-react";
import { Header } from "@/components/header";
import { AnalysisProgress } from "@/components/analysis-progress";
import { useAuth } from "@/hooks/use-auth";
import {
  GEMINI_MODELS,
  useAISettingsStore,
  type AIProvider,
} from "@/store/ai-settings-store";

const MAX_PDF_BYTES = 3 * 1024 * 1024;

export default function AnalyzePage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  const {
    hydrated,
    hydrate,
    provider,
    geminiKey,
    geminiModel,
    openrouterKey,
    openrouterModel,
    setProvider,
    setGeminiKey,
    setGeminiModel,
    setOpenRouterKey,
    setOpenRouterModel,
    clearKeys,
    getActiveConfig,
  } = useAISettingsStore();

  const [manualKeyPanelOpen, setManualKeyPanelOpen] = useState<boolean | null>(
    null,
  );
  const [showApiKey, setShowApiKey] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <p className="measured text-muted-ink">Loading workspace…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const activeAI = getActiveConfig();
  const keyPanelOpen =
    manualKeyPanelOpen ?? (hydrated && !activeAI.isConfigured);

  const acceptValidatedFile = (file: File): boolean => {
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      toast.error("Select a PDF file.");
      return false;
    }
    if (file.size > MAX_PDF_BYTES) {
      toast.error("PDF exceeds the 3 MB size limit.");
      return false;
    }
    setCvFile(file);
    return true;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!acceptValidatedFile(file)) {
      e.target.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      acceptValidatedFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const aiCfg = getActiveConfig();
    if (!aiCfg.isConfigured) {
      setManualKeyPanelOpen(true);
      toast.error("Add your Gemini or OpenRouter API key first.");
      return;
    }

    if (!jobTitle.trim() || !jobDescription.trim() || !cvFile) {
      toast.error("Provide the role title, job posting, and a PDF resume.");
      return;
    }

    setIsAnalyzing(true);

    try {
      const payload = new FormData();
      payload.append("jobTitle", jobTitle.trim());
      payload.append("jobDescription", jobDescription.trim());
      payload.append("cvFile", cvFile);

      const res = await fetch("/api/analyze", {
        method: "POST",
        credentials: "include",
        headers: {
          "X-AI-Provider": aiCfg.provider,
          "X-AI-Api-Key": aiCfg.apiKey,
          "X-AI-Model": aiCfg.model,
        },
        body: payload,
      });

      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        analysisId?: string;
        error?: string;
      };

      if (!res.ok || !data.analysisId) {
        throw new Error(data.error || "Analysis failed. Try again.");
      }

      toast.success("Evaluation recorded.");
      router.push(`/analyze/${data.analysisId}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Analysis failed.",
      );
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        {isAnalyzing ? (
          <AnalysisProgress isAnalyzing={true} />
        ) : (
          <div className="hm-container py-12 max-w-4xl space-y-8">
            <div className="space-y-2">
              <h1 className="!text-[var(--text-section)]">
                New role evaluation
              </h1>
              <p className="lead">
                Set your API key in this browser, paste the job posting, and
                attach a text-based PDF resume.
              </p>
            </div>

            {/* Panel 1: BYOK Credential Seam Unit */}
            <section aria-label="AI provider key" className="panels">
              <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <h2 className="!text-base">API key</h2>
                  {activeAI.isConfigured ? (
                    <span className="measured text-instrument">
                      {activeAI.provider} / {activeAI.model}
                    </span>
                  ) : (
                    <span className="measured text-person">
                      key required in localStorage
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <span
                    className={`c-chip ${
                      activeAI.isConfigured ? "c-chip--ok" : "c-chip--person"
                    }`}
                  >
                    {activeAI.isConfigured ? "Key set" : "Not set"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setManualKeyPanelOpen(!keyPanelOpen)}
                    aria-expanded={keyPanelOpen}
                    className="c-btn h-9 min-h-9 px-3"
                  >
                    {keyPanelOpen ? "Close" : "Configure"}
                  </button>
                </div>
              </div>

              {keyPanelOpen && (
                <>
                  {/* Flush 2-tab provider selector */}
                  <div
                    className="grid grid-cols-2 gap-[var(--rule-hair)] bg-[var(--color-rule)]"
                    role="tablist"
                    aria-label="AI provider"
                  >
                    {(
                      [
                        { id: "gemini", label: "Google Gemini" },
                        { id: "openrouter", label: "OpenRouter" },
                      ] as { id: AIProvider; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        role="tab"
                        aria-selected={provider === opt.id}
                        onClick={() => setProvider(opt.id)}
                        className={`h-10 px-4 text-sm font-medium cursor-pointer ${
                          provider === opt.id
                            ? "cell-cool"
                            : "bg-[var(--color-paper-2)] text-muted-ink hover:text-[var(--color-ink)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="p-5 space-y-4">
                    {provider === "gemini" ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-baseline justify-between">
                            <label
                              htmlFor="gemini-key"
                              className="text-sm font-medium text-muted-ink"
                            >
                              Google AI Studio key
                            </label>
                            <a
                              href="https://aistudio.google.com/apikey"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-muted-ink c-link"
                            >
                              Get key
                            </a>
                          </div>
                          <div className="relative">
                            <input
                              id="gemini-key"
                              type={showApiKey ? "text" : "password"}
                              value={geminiKey}
                              onChange={(e) => setGeminiKey(e.target.value)}
                              placeholder="AIza…"
                              autoComplete="off"
                              className="c-input pr-11"
                            />
                            <button
                              type="button"
                              onClick={() => setShowApiKey((p) => !p)}
                              aria-label={
                                showApiKey ? "Hide API key" : "Show API key"
                              }
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 inline-flex items-center justify-center rounded text-muted-ink hover:text-[var(--color-ink)] cursor-pointer"
                            >
                              {showApiKey ? (
                                <EyeOff
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Eye className="h-4 w-4" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="gemini-model"
                            className="block text-sm font-medium text-muted-ink"
                          >
                            Model
                          </label>
                          <select
                            id="gemini-model"
                            value={geminiModel}
                            onChange={(e) => setGeminiModel(e.target.value)}
                            className="c-input"
                          >
                            {GEMINI_MODELS.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-baseline justify-between">
                            <label
                              htmlFor="openrouter-key"
                              className="text-sm font-medium text-muted-ink"
                            >
                              OpenRouter key
                            </label>
                            <a
                              href="https://openrouter.ai/keys"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-muted-ink c-link"
                            >
                              Get key
                            </a>
                          </div>
                          <div className="relative">
                            <input
                              id="openrouter-key"
                              type={showApiKey ? "text" : "password"}
                              value={openrouterKey}
                              onChange={(e) => setOpenRouterKey(e.target.value)}
                              placeholder="sk-or-v1-…"
                              autoComplete="off"
                              className="c-input pr-11"
                            />
                            <button
                              type="button"
                              onClick={() => setShowApiKey((p) => !p)}
                              aria-label={
                                showApiKey ? "Hide API key" : "Show API key"
                              }
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 inline-flex items-center justify-center rounded text-muted-ink hover:text-[var(--color-ink)] cursor-pointer"
                            >
                              {showApiKey ? (
                                <EyeOff
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Eye className="h-4 w-4" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="openrouter-model"
                            className="block text-sm font-medium text-muted-ink"
                          >
                            Model identifier
                          </label>
                          <input
                            id="openrouter-model"
                            type="text"
                            value={openrouterModel}
                            onChange={(e) => setOpenRouterModel(e.target.value)}
                            placeholder="google/gemma-4-31b-it:free"
                            className="c-input measured"
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-ink">
                      <span>
                        Stored in browser localStorage only. Never saved in
                        PostgreSQL.
                      </span>
                      {(geminiKey || openrouterKey) && (
                        <button
                          type="button"
                          onClick={() => {
                            clearKeys();
                            toast.success("Removed saved keys from browser.");
                          }}
                          className="c-link text-[var(--color-ink)] cursor-pointer bg-transparent border-0 p-0"
                        >
                          Clear browser key
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </section>

            {/* Panel 2: Role & PDF Input Form */}
            <form onSubmit={handleSubmit} className="panels">
              <div className="p-6 space-y-5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="jobTitle"
                    className="block text-sm font-medium text-muted-ink"
                  >
                    Role title
                  </label>
                  <input
                    id="jobTitle"
                    name="jobTitle"
                    type="text"
                    maxLength={300}
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="Senior Backend Engineer, Go"
                    className="c-input"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="jobDescription"
                    className="block text-sm font-medium text-muted-ink"
                  >
                    Job posting and responsibilities
                  </label>
                  <textarea
                    id="jobDescription"
                    name="jobDescription"
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste the full job description, required stack, and responsibilities…"
                    rows={9}
                    className="c-textarea resize-y"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-sm font-medium text-muted-ink">
                    Resume PDF
                  </span>

                  {cvFile ? (
                    <div className="rounded-[var(--radius-pill)] border border-[var(--color-rule-2)] bg-[var(--color-paper-3)] px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-medium text-[var(--color-ink)] truncate">
                          {cvFile.name}
                        </p>
                        <p className="measured text-instrument">
                          {(cvFile.size / 1024 / 1024).toFixed(2)}&nbsp;MB
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCvFile(null)}
                        aria-label="Remove selected PDF"
                        className="c-btn h-9 min-h-9 w-9 px-0"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="cvFile"
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      className={`block rounded-[var(--radius-pill)] border border-dashed px-6 py-9 text-center cursor-pointer transition-colors ${
                        isDragging
                          ? "border-[var(--color-accent)] bg-[var(--color-paper-3)]"
                          : "border-[var(--color-rule-2)] bg-[var(--color-paper-3)] hover:border-[var(--color-ink-2)]"
                      }`}
                    >
                      <span className="block text-sm font-medium text-[var(--color-ink)]">
                        Drop a PDF resume here, or click to select
                      </span>
                      <span className="block text-xs text-muted-ink mt-1">
                        Selectable-text PDF only, up to 3&nbsp;MB
                      </span>
                      <input
                        id="cvFile"
                        name="cvFile"
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={handleFileChange}
                        className="sr-only"
                        required
                      />
                    </label>
                  )}
                </div>
              </div>

              <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-muted-ink">
                  Saves to your private vault slot upon completion.
                </p>
                <button
                  type="submit"
                  disabled={isAnalyzing}
                  className="c-btn c-btn--primary c-btn--lg"
                >
                  Run evaluation
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
