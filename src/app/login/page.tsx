"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  LogIn,
  Moon,
  Sparkles,
  Sun,
  UserPlus,
  X,
} from "lucide-react";
import {
  useAuth,
  useTheme,
  useToast,
} from "@/components/shared/AppProviders";
import { GoogleAccountPickerModal } from "@/components/auth/GoogleAccountPickerModal";
import type { UserDTO } from "@/types/domain";

export default function LoginPage() {
  const router = useRouter();
  const { user, demoAccounts, loading, refreshAuth } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();
  const { showToast } = useToast();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [nim, setNim] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [googleLoadingEmail, setGoogleLoadingEmail] = useState<string | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showForgotInfo, setShowForgotInfo] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/");
    }
  }, [loading, user, router]);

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
        throw new Error(data.error || "Gagal masuk dengan akun Google.");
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
        err instanceof Error ? err.message : "Gagal masuk dengan akun Google."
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

  if (loading || user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4">
        <Loader2 className="h-7 w-7 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-x-hidden bg-[var(--bg)] px-4 py-14 text-[var(--on-surface)]">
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

        {/* Google SSO Button */}
        <div className="mt-6">
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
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
            <span>Lanjutkan dengan Google</span>
          </button>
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

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-3.5 py-2.5 text-sm font-medium text-[var(--on-status-danger-container)]"
          >
            {errorMsg}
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

          {showForgotInfo && mode === "login" && (
            <div className="rounded-xl border border-[var(--status-progress-border)] bg-[var(--status-progress-container)] p-3 text-xs text-[var(--on-status-progress-container)]">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <p className="font-bold">Info Pemulihan Kata Sandi (Mode Demo)</p>
                  <p>
                    Semua akun kampus demo menggunakan kata sandi{" "}
                    <code className="font-mono-tabular rounded bg-[var(--surface)] px-1.5 py-0.5 font-bold text-[var(--on-surface)]">
                      password123
                    </code>
                    . Anda juga dapat langsung masuk melalui tombol{" "}
                    <strong>Lanjutkan dengan Google</strong> di atas.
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

        {/* Quick Testing Helper Hint */}
        {mode === "login" && (
          <div className="mt-5 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-lowest)] p-3.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--on-surface)]">
                  Akun Uji Cepat (Ketua Proyek):
                </p>
                <p className="font-mono-tabular truncate text-[11px] text-[var(--on-surface-variant)]">
                  raka.240511@student.uny.ac.id
                </p>
                <p className="font-mono-tabular text-[11px] text-[var(--on-surface-variant)]">
                  Sandi: password123
                </p>
              </div>
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--primary)] transition-colors hover:bg-[var(--secondary-container)] hover:text-[var(--on-secondary-container)]"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Isi Otomatis</span>
              </button>
            </div>
          </div>
        )}
      </div>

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
