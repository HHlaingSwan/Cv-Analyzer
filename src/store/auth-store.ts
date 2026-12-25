import { create } from "zustand";

export interface AppUser {
  id: string;
  email: string;
  created_at?: string;
}

interface AuthState {
  user: AppUser | null;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  hasInitialized: boolean;
  initialize: () => Promise<() => void>;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  reset: () => void;
}

let inflightInit: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  error: null,
  isAuthenticated: false,
  hasInitialized: false,

  reset: () =>
    set({
      user: null,
      isLoading: false,
      error: null,
      isAuthenticated: false,
      hasInitialized: false,
    }),

  initialize: async () => {
    if (get().hasInitialized) {
      return () => {};
    }

    if (!inflightInit) {
      inflightInit = (async () => {
        try {
          const res = await fetch("/api/auth/me", {
            method: "GET",
            credentials: "include",
            cache: "no-store",
          });
          if (!res.ok) {
            set({
              user: null,
              isAuthenticated: false,
              isLoading: false,
              hasInitialized: true,
            });
            return;
          }
          const data = (await res.json()) as { user: AppUser | null };
          set({
            user: data.user ?? null,
            isAuthenticated: Boolean(data.user),
            isLoading: false,
            hasInitialized: true,
          });
        } catch {
          set({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            hasInitialized: true,
          });
        } finally {
          inflightInit = null;
        }
      })();
    }

    await inflightInit;
    return () => {};
  },

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        user?: AppUser;
        error?: string;
      };
      if (!res.ok || !data.user) {
        throw new Error(data.error || "Invalid email or password.");
      }
      set({
        user: data.user,
        isAuthenticated: true,
        isLoading: false,
        hasInitialized: true,
        error: null,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Sign in failed.";
      set({ error: msg, isLoading: false });
      throw error;
    }
  },

  signup: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        user?: AppUser;
        error?: string;
      };
      if (!res.ok || !data.user) {
        throw new Error(data.error || "Could not create account.");
      }
      set({
        user: data.user,
        isAuthenticated: true,
        isLoading: false,
        hasInitialized: true,
        error: null,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Registration failed.";
      set({ error: msg, isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    set({ isLoading: true, error: null });
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        hasInitialized: true,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Sign out failed.";
      set({ error: msg, isLoading: false });
      throw error;
    }
  },
}));
