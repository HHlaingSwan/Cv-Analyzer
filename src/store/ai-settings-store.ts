import { create } from "zustand";

export type AIProvider = "gemini" | "openrouter";

export const GEMINI_MODELS = [
  { id: "gemini-helium", label: "Gemini Helium (Recommended fast default)" },
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite (Fastest)" },
  { id: "gemini-4-neon", label: "Gemini 4 Neon (Deep reasoning)" },
  { id: "gemini-4-carbon", label: "Gemini 4 Carbon (Frontier reasoning)" },
] as const;

const STORAGE_KEY = "cv_analyzer_ai_byok_v1";

interface PersistedAISettings {
  provider: AIProvider;
  geminiKey: string;
  geminiModel: string;
  openrouterKey: string;
  openrouterModel: string;
}

interface AISettingsState extends PersistedAISettings {
  hydrated: boolean;
  hydrate: () => void;
  setProvider: (provider: AIProvider) => void;
  setGeminiKey: (key: string) => void;
  setGeminiModel: (model: string) => void;
  setOpenRouterKey: (key: string) => void;
  setOpenRouterModel: (model: string) => void;
  clearKeys: () => void;
  getActiveConfig: () => {
    provider: AIProvider;
    apiKey: string;
    model: string;
    isConfigured: boolean;
  };
}

const defaults: PersistedAISettings = {
  provider: "gemini",
  geminiKey: "",
  geminiModel: "gemini-helium",
  openrouterKey: "",
  openrouterModel: "google/gemma-4-31b-it:free",
};

function persistToStorage(state: PersistedAISettings) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

function pickPersisted(state: AISettingsState): PersistedAISettings {
  return {
    provider: state.provider,
    geminiKey: state.geminiKey,
    geminiModel: state.geminiModel,
    openrouterKey: state.openrouterKey,
    openrouterModel: state.openrouterModel,
  };
}

export const useAISettingsStore = create<AISettingsState>((set, get) => ({
  ...defaults,
  hydrated: false,

  hydrate: () => {
    if (get().hydrated || typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        set({ hydrated: true });
        return;
      }
      const parsed = JSON.parse(raw) as Partial<PersistedAISettings>;
      set({
        provider:
          parsed.provider === "openrouter" ? "openrouter" : "gemini",
        geminiKey: typeof parsed.geminiKey === "string" ? parsed.geminiKey : "",
        geminiModel:
          typeof parsed.geminiModel === "string" && parsed.geminiModel.trim()
            ? parsed.geminiModel.trim()
            : defaults.geminiModel,
        openrouterKey:
          typeof parsed.openrouterKey === "string" ? parsed.openrouterKey : "",
        openrouterModel:
          typeof parsed.openrouterModel === "string" &&
          parsed.openrouterModel.trim()
            ? parsed.openrouterModel.trim()
            : defaults.openrouterModel,
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  setProvider: (provider) => {
    set({ provider });
    persistToStorage(pickPersisted(get()));
  },

  setGeminiKey: (geminiKey) => {
    set({ geminiKey });
    persistToStorage(pickPersisted(get()));
  },

  setGeminiModel: (geminiModel) => {
    set({ geminiModel });
    persistToStorage(pickPersisted(get()));
  },

  setOpenRouterKey: (openrouterKey) => {
    set({ openrouterKey });
    persistToStorage(pickPersisted(get()));
  },

  setOpenRouterModel: (openrouterModel) => {
    set({ openrouterModel });
    persistToStorage(pickPersisted(get()));
  },

  clearKeys: () => {
    set({ geminiKey: "", openrouterKey: "" });
    persistToStorage(pickPersisted(get()));
  },

  getActiveConfig: () => {
    const s = get();
    if (s.provider === "openrouter") {
      const apiKey = s.openrouterKey.trim();
      return {
        provider: "openrouter",
        apiKey,
        model: s.openrouterModel.trim() || defaults.openrouterModel,
        isConfigured: apiKey.length > 0,
      };
    }
    const apiKey = s.geminiKey.trim();
    return {
      provider: "gemini",
      apiKey,
      model: s.geminiModel.trim() || defaults.geminiModel,
      isConfigured: apiKey.length > 0,
    };
  },
}));
