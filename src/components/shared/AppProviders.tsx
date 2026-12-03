"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Info, AlertTriangle, X, RotateCcw } from "lucide-react";
import type { UserDTO } from "@/types/domain";

const THEME_STORAGE_KEY = "pk_theme";
const THEME_CHANGE_EVENT = "pk-theme-change";

interface AuthContextValue {
  user: UserDTO | null;
  demoAccounts: UserDTO[];
  googleOAuthEnabled: boolean;
  authError: string | null;
  loading: boolean;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
}

interface ThemeContextValue {
  darkMode: boolean;
  toggleDarkMode: () => void;
}

export interface ToastOptions {
  message: string;
  type?: "info" | "success" | "warning" | "error";
  undoAction?: () => void | Promise<void>;
}

interface ActiveToast extends ToastOptions {
  id: number;
}

interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
const ToastContext = createContext<ToastContextValue | undefined>(undefined);

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === THEME_STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
  };
}

function getThemeSnapshot(): boolean {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === "dark";
  } catch {
    return false;
  }
}

function getServerThemeSnapshot(): boolean {
  return false;
}

interface AuthMePayload {
  user?: UserDTO | null;
  demoAccounts?: UserDTO[];
  googleOAuthEnabled?: boolean;
  dbError?: string | null;
  error?: string | null;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<UserDTO | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<UserDTO[]>([]);
  const [googleOAuthEnabled, setGoogleOAuthEnabled] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const darkMode = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const [toast, setToast] = useState<ActiveToast | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    document.documentElement.style.colorScheme = darkMode ? "dark" : "light";
  }, [darkMode]);

  const toggleDarkMode = useCallback(() => {
    try {
      const next = !getThemeSnapshot();
      window.localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
      window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, []);

  const applyAuthResponse = useCallback(
    (ok: boolean, data: AuthMePayload | null) => {
      setUser(ok ? (data?.user ?? null) : null);
      if (Array.isArray(data?.demoAccounts)) {
        setDemoAccounts(data.demoAccounts);
      }
      setGoogleOAuthEnabled(Boolean(data?.googleOAuthEnabled));
      setAuthError(
        data?.dbError ??
          (!ok
            ? data?.error || "Gagal memeriksa status autentikasi."
            : null)
      );
    },
    []
  );

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = (await res
        .json()
        .catch(() => null)) as AuthMePayload | null;
      applyAuthResponse(res.ok, data);
    } catch {
      setUser(null);
      setAuthError("Gagal memeriksa status autentikasi.");
    } finally {
      setLoading(false);
    }
  }, [applyAuthResponse]);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (res) => {
        const data = (await res
          .json()
          .catch(() => null)) as AuthMePayload | null;
        if (!active) return;
        applyAuthResponse(res.ok, data);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setAuthError("Gagal memeriksa status autentikasi.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyAuthResponse]);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      router.push("/login");
      router.refresh();
    }
  }, [router]);

  const clearToastTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    clearToastTimer();
    setToast(null);
  }, [clearToastTimer]);

  const showToast = useCallback(
    (options: ToastOptions) => {
      clearToastTimer();
      const id = Date.now();
      setToast({ ...options, id });
      timerRef.current = setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, 5000);
    },
    [clearToastTimer]
  );

  useEffect(() => {
    return () => clearToastTimer();
  }, [clearToastTimer]);

  const handleUndo = async () => {
    if (!toast?.undoAction) return;
    const action = toast.undoAction;
    dismissToast();
    await action();
  };

  const ToastIcon =
    toast?.type === "success"
      ? CheckCircle2
      : toast?.type === "warning" || toast?.type === "error"
        ? AlertTriangle
        : Info;

  return (
    <AuthContext.Provider
      value={{
        user,
        demoAccounts,
        googleOAuthEnabled,
        authError,
        loading,
        refreshAuth,
        logout,
      }}
    >
      <ThemeContext.Provider value={{ darkMode, toggleDarkMode }}>
        <ToastContext.Provider value={{ showToast }}>
          <div
            className={`${
              darkMode ? "dark " : ""
            }min-h-screen bg-[var(--bg)] text-[var(--on-surface)] transition-colors duration-150`}
          >
            {children}

            {toast && (
              <div
                role="status"
                aria-live="polite"
                className={`animate-surface-enter fixed bottom-20 md:bottom-5 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm shadow-xl ${
                  darkMode
                    ? "border-[var(--outline-variant)] bg-[var(--surface-high)] text-[var(--on-surface)]"
                    : "border-[#414754] bg-[#1D2027] text-[#E0E2EC]"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <ToastIcon
                    className="h-4 w-4 shrink-0 text-[#ADC7FF]"
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium">{toast.message}</span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {toast.undoAction && (
                    <button
                      type="button"
                      onClick={() => void handleUndo()}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-[#ADC7FF] transition-colors hover:bg-white/10"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Urungkan</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={dismissToast}
                    aria-label="Tutup notifikasi"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#C1C6D6] transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </ToastContext.Provider>
      </ThemeContext.Provider>
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AppProviders>");
  }
  return ctx;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used inside <AppProviders>");
  }
  return ctx;
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used inside <AppProviders>");
  }
  return ctx;
}
