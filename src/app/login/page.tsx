"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  Loader2,
  LogIn,
  Moon,
  Sparkles,
  Sun,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  useAuth,
  useTheme,
  useToast,
} from "@/components/shared/AppProviders";
import { GoogleAccountPickerModal } from "@/components/auth/GoogleAccountPickerModal";
import type { UserDTO } from "@/types/domain";

const OAUTH_ERROR_MAP: Record<string, string> = {
  google_not_configured:
    "Google OAuth belum dikonfigurasi di server. Gunakan form email atau akun simulasi di bawah.",
  google_cancelled: "Proses masuk dengan Google dibatalkan.",
  google_state_invalid:
    "Sesi verifikasi Google kedaluwarsa atau tidak valid. Silakan coba masuk lagi.",
  google_db_error:
    "Berhasil autentikasi Google, tetapi gagal menyimpan akun ke database. Periksa koneksi database.",
  google_failed:
    "Gagal menyelesaikan autentikasi Google. Silakan coba kembali.",
};

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    user,
    demoAccounts,
    googleOAuthEnabled,
    authError,
    loading,
    refreshAuth,
  } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();
  const { showToast } = useToast();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [nim, setNim] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [oauthSetupOpen, setOauthSetupOpen] = useState(false);
  const [copiedRedirect, setCopiedRedirect] = useState(false);
  const [googleLoadingEmail, setGoogleLoadingEmail] = useState<string | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showForgotInfo, setShowForgotInfo] = useState(false);

  const oauthErrorCode = searchParams.get("error");
  const oauthErrorMsg = oauthErrorCode
    ? OAUTH_ERROR_MAP[oauthErrorCode] ??
      "Terjadi kendala saat masuk dengan Google."
    : null;

  useEffect(() => {
    if (!loading && user) {
      router.replace("/");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!oauthSetupOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOauthSetupOpen(false);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [oauthSetupOpen]);

  const redirectUri =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/auth/google/callback`
      : "/api/auth/google/callback";

  const handleCopyRedirectUri = async () => {
    try {
      await navigator.clipboard.writeText(redirectUri);
      setCopiedRedirect(true);
      showToast({
        message: "Redirect URI disalin ke clipboard!",
        type: "success",
      });
      setTimeout(() => setCopiedRedirect(false), 2000);
    } catch {
      showToast({
        message: "Salin URI secara manual dari kotak di atas.",
        type: "warning",
      });
    }
  };

  const handleGoogleAccountSelect = async (account: UserDTO) => {
    setErrorMsg(null);
    setGoogleLoadingEmail(account.email);
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: account.email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Gagal masuk dengan akun simulasi.");
      }
      await refreshAuth();
      setPickerOpen(false);
      showToast({
        message: `Selamat datang, ${account.name}!`,
        type: "success",
      });
      router.push("/");
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal masuk dengan akun simulasi."
      );
    } finally {
      setGoogleLoadingEmail(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email: email.trim(), password }
          : {
              name: name.trim(),
              nim: nim.trim() || undefined,
              email: email.trim(),
              password,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.error ||
            (mode === "login"
              ? "Email atau kata sandi salah."
              : "Gagal mendaftarkan akun.")
        );
      }

      await refreshAuth();
      showToast({
        message:
          mode === "login"
            ? `Selamat datang kembali, ${data.user?.name ?? ""}!`
            : `Akun ${data.user?.name ?? ""} berhasil dibuat!`,
        type: "success",
      });
      router.push("/");
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan autentikasi."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = () => {
    setMode("login");
    setEmail("raka.240511@student.uny.ac.id");
    setPassword("password123");
    setErrorMsg(null);
  };

  const displayError = errorMsg || authError || oauthErrorMsg;

  if (loading || user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4">
        <Loader2 className="h-7 w-7 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-x-clip bg-[var(--bg)] px-4 py-16 text-[var(--on-surface)]">
      {/* Top-right compact Theme Toggle */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
        <button
          type="button"
          onClick={toggleDarkMode}
          aria-pressed={darkMode}
          aria-label={
            darkMode ? "Aktifkan Mode Terang" : "Aktifkan Mode Gelap"
          }
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[var(--outline-variant)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--on-surface)] transition-colors duration-150 hover:bg-[var(--surface-high)]"
        >
          {darkMode ? (
            <>
              <Sun
                className="h-4 w-4 shrink-0 text-[#F9AB00]"
                aria-hidden="true"
              />
              <span>Mode Terang</span>
            </>
          ) : (
            <>
              <Moon
                className="h-4 w-4 shrink-0 text-[var(--on-surface-variant)]"
                aria-hidden="true"
              />
              <span>Mode Gelap</span>
            </>
          )}
        </button>
      </div>

      <div className="w-full max-w-md rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface)] p-6 sm:p-8">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="font-display flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1E8E3E] to-[#1A73E8] text-lg font-bold text-white">
            KK
          </div>
          <h1 className="font-display mt-3 text-xl font-bold text-[var(--on-surface)] sm:text-2xl">
            Masuk ke KelompokKu
          </h1>
          <p className="mt-1 text-sm text-[var(--on-surface-variant)]">
            KelompokKu — Pantau sub-tugas, PIC, kendala, dan deadline kelompok
          </p>
        </div>

        {/* Primary Google Sign-In Button */}
        <div className="mt-6">
          {googleOAuthEnabled ? (
            <a
              href="/api/auth/google/start"
              className="flex min-h-[44px] w-full items-center justify-center gap-3 rounded-full border border-[var(--outline-variant)] bg-[var(--surface-high)] px-4 py-2.5 text-sm font-semibold text-[var(--on-surface)] transition-colors duration-150 hover:bg-[var(--surface-highest)]"
            >
              <svg
                className="h-5 w-5 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.04v3.14C3.05 21.18 7.21 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.03 14.04A7.18 7.18 0 0 1 4.65 12c0-.71.13-1.4.38-2.04V6.82H1.04A11.98 11.98 0 0 0 0 12c0 1.93.46 3.76 1.04 5.18l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.82 1.04 6.82l3.99 3.14c.98-2.94 3.73-5.21 6.97-5.21Z"
                />
              </svg>
              <span>Masuk dengan Google</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setOauthSetupOpen(true);
              }}
              className="flex min-h-[44px] w-full items-center justify-center gap-3 rounded-full border border-[var(--outline-variant)] bg-[var(--surface-high)] px-4 py-2.5 text-sm font-semibold text-[var(--on-surface)] transition-colors duration-150 hover:bg-[var(--surface-highest)]"
            >
              <svg
                className="h-5 w-5 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.04v3.14C3.05 21.18 7.21 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.03 14.04A7.18 7.18 0 0 1 4.65 12c0-.71.13-1.4.38-2.04V6.82H1.04A11.98 11.98 0 0 0 0 12c0 1.93.46 3.76 1.04 5.18l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.82 1.04 6.82l3.99 3.14c.98-2.94 3.73-5.21 6.97-5.21Z"
                />
              </svg>
              <span>Masuk dengan Google</span>
            </button>
          )}
        </div>

        {/* Divider */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[var(--outline-variant)]" />
          <span className="text-xs font-medium text-[var(--on-surface-variant)]">
            atau masuk dengan email
          </span>
          <div className="h-px flex-1 bg-[var(--outline-variant)]" />
        </div>

        {/* Masuk / Daftar Toggle */}
        <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-lowest)] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setErrorMsg(null);
            }}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors ${
              mode === "login"
                ? "bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                : "text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]"
            }`}
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>Masuk</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setErrorMsg(null);
              setShowForgotInfo(false);
            }}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-colors ${
              mode === "register"
                ? "bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                : "text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]"
            }`}
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Daftar</span>
          </button>
        </div>

        {displayError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-3.5 py-2.5 text-sm font-medium text-[var(--on-status-danger-container)]"
          >
            {displayError}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          {mode === "register" && (
            <>
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1 block text-xs font-semibold text-[var(--on-surface)]"
                >
                  Nama Lengkap{" "}
                  <span className="text-[var(--status-danger)]">*</span>
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Andi Wijaya"
                  className="min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-lowest)] px-3.5 text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-variant)]/70 focus:border-[var(--primary)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-nim"
                  className="mb-1 block text-xs font-semibold text-[var(--on-surface)]"
                >
                  NIM Mahasiswa (Opsional)
                </label>
                <input
                  id="auth-nim"
                  type="text"
                  value={nim}
                  onChange={(e) => setNim(e.target.value)}
                  placeholder="Contoh: 24051130110"
                  className="font-mono-tabular min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-lowest)] px-3.5 text-sm text-[var(--on-surface)] placeholder:font-sans placeholder:text-[var(--on-surface-variant)]/70 focus:border-[var(--primary)] focus:outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1 block text-xs font-semibold text-[var(--on-surface)]"
            >
              Email Kampus / Pribadi{" "}
              <span className="text-[var(--status-danger)]">*</span>
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama.240511@student.uny.ac.id"
              className="min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-lowest)] px-3.5 text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-variant)]/70 focus:border-[var(--primary)] focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="auth-password"
                className="text-xs font-semibold text-[var(--on-surface)]"
              >
                Kata Sandi{" "}
                <span className="text-[var(--status-danger)]">*</span>
              </label>
              {mode === "login" && (
                <button
                  type="button"
                  onClick={() => setShowForgotInfo((prev) => !prev)}
                  className="inline-flex min-h-[44px] items-center gap-1 px-1 text-xs font-semibold text-[var(--primary)] hover:underline"
                >
                  <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Lupa kata sandi?</span>
                </button>
              )}
            </div>
            <div className="relative flex items-center">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-lowest)] pr-12 pl-3.5 text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-variant)]/70 focus:border-[var(--primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
                className="absolute right-0 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {mode === "register" && (
            <p className="text-xs text-[var(--on-surface-variant)]">
              Akun baru langsung tersimpan ke database PostgreSQL.
            </p>
          )}

          {showForgotInfo && mode === "login" && (
            <div className="rounded-xl border border-[var(--status-progress-border)] bg-[var(--status-progress-container)] p-3 text-xs text-[var(--on-status-progress-container)]">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <p className="font-bold">Info Pemulihan Kata Sandi (Mode Demo)</p>
                  <p>
                    Semua akun simulasi menggunakan kata sandi{" "}
                    <code className="font-mono-tabular rounded bg-[var(--surface)] px-1.5 py-0.5 font-bold text-[var(--on-surface)]">
                      password123
                    </code>
                    . Anda juga dapat memilih akun simulasi di bagian bawah.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowForgotInfo(false)}
                  aria-label="Tutup info kata sandi"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg hover:bg-[var(--surface)]/30"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[var(--primary-container)] px-4 py-2.5 text-sm font-bold text-[var(--on-primary-container)] transition-colors hover:bg-[#1967D2] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {mode === "login" ? "Masuk ke KelompokKu" : "Daftar & Masuk"}
            </span>
          </button>
        </form>

        {/* Separate Demo / Simulation Section */}
        <div className="mt-6 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-lowest)] p-4">
          <p className="font-display text-xs font-bold uppercase tracking-wide text-[var(--on-surface)]">
            Mode Uji Coba / Simulasi Kelompok 3
          </p>
          <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
            Masuk cepat tanpa registrasi untuk menguji peran Ketua &amp; Anggota.
          </p>

          <div className="mt-3 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-high)]"
            >
              <Users className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
              <span>Pilih Akun Simulasi (5 Mahasiswa)</span>
            </button>

            <button
              type="button"
              onClick={fillDemoCredentials}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--primary)] transition-colors hover:bg-[var(--secondary-container)] hover:text-[var(--on-secondary-container)]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Isi Otomatis Ketua (Raka)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline Setup Google OAuth Modal when env vars aren't configured */}
      {oauthSetupOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="oauth-setup-title"
          onClick={() => setOauthSetupOpen(false)}
        >
          <div
            className="animate-surface-enter w-full max-w-md rounded-t-2xl border border-[var(--outline-variant)] bg-[var(--surface-high)] shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-3 sm:hidden" aria-hidden="true">
              <div className="mx-auto h-1 w-10 rounded-full bg-[var(--outline)]/40" />
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-[var(--outline-variant)] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--secondary-container)] text-[var(--on-secondary-container)]">
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="oauth-setup-title"
                    className="font-display text-base font-bold text-[var(--on-surface)]"
                  >
                    Setup Google OAuth 2.0
                  </h2>
                  <p className="text-xs text-[var(--on-surface-variant)]">
                    Login Google asli membutuhkan konfigurasi kredensial
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOauthSetupOpen(false)}
                aria-label="Tutup panduan Google OAuth"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-highest)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 px-5 py-4 text-xs leading-relaxed text-[var(--on-surface-variant)]">
              <p>
                Tambahkan{" "}
                <code className="font-mono-tabular rounded bg-[var(--surface-lowest)] px-1.5 py-0.5 font-semibold text-[var(--on-surface)]">
                  GOOGLE_CLIENT_ID
                </code>{" "}
                dan{" "}
                <code className="font-mono-tabular rounded bg-[var(--surface-lowest)] px-1.5 py-0.5 font-semibold text-[var(--on-surface)]">
                  GOOGLE_CLIENT_SECRET
                </code>{" "}
                pada Vercel / Environment Variables Anda, lalu daftarkan Authorized Redirect URI berikut di Google Cloud Console:
              </p>

              <div className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-lowest)] p-3">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--on-surface-variant)]">
                  Authorized Redirect URI
                </p>
                <p className="font-mono-tabular break-all text-xs font-semibold text-[var(--on-surface)]">
                  {redirectUri}
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyRedirectUri()}
                  className="mt-2.5 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--secondary-container)] hover:text-[var(--on-secondary-container)]"
                >
                  {copiedRedirect ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tersalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Salin Redirect URI</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 rounded-b-2xl border-t border-[var(--outline-variant)] bg-[var(--surface-low)] px-5 py-3.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setOauthSetupOpen(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--on-surface)] hover:bg-[var(--surface-highest)]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setOauthSetupOpen(false);
                  setPickerOpen(true);
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[var(--primary-container)] px-4 text-xs font-bold text-[var(--on-primary-container)] hover:bg-[#1967D2]"
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>Gunakan Akun Simulasi Sementara</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <GoogleAccountPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        accounts={demoAccounts}
        onSelectAccount={handleGoogleAccountSelect}
        loadingEmail={googleLoadingEmail}
      />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg)]">
          <Loader2 className="h-7 w-7 animate-spin text-[var(--primary)]" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
