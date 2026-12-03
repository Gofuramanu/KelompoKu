"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock,
  Home,
  Loader2,
  LogOut,
  Menu,
  Moon,
  Sun,
  Users,
  X,
} from "lucide-react";
import {
  useAuth,
  useTheme,
  useToast,
} from "@/components/shared/AppProviders";
import type { UserDTO } from "@/types/domain";

export interface AppShellProps {
  children: React.ReactNode;
  breadcrumb?: string;
  activeNav?: "beranda" | "tenggat" | "tugas" | "arsip";
  onQuickAdd?: () => void;
  onOpenWhatsApp?: () => void;
  hideMobileBottomNav?: boolean;
  mobileBackHref?: string;
}

const NAV_ITEMS = [
  {
    key: "beranda" as const,
    label: "Beranda",
    href: "/?view=beranda",
    icon: Home,
  },
  {
    key: "tenggat" as const,
    label: "Tenggat",
    href: "/?view=tenggat",
    icon: Clock,
  },
  {
    key: "tugas" as const,
    label: "Tugas",
    href: "/?view=tugas",
    icon: CheckSquare,
  },
  {
    key: "arsip" as const,
    label: "Arsip",
    href: "/?view=arsip",
    icon: Archive,
  },
];

export function AppShell({
  children,
  breadcrumb,
  activeNav = "beranda",
  hideMobileBottomNav = false,
  mobileBackHref,
}: AppShellProps) {
  const router = useRouter();
  const { user, demoAccounts, loading, refreshAuth, logout } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();
  const { showToast } = useToast();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [switchingEmail, setSwitchingEmail] = useState<string | null>(null);

  const userMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [userMenuOpen]);

  const handleSwitchDemoAccount = async (account: UserDTO) => {
    if (account.email === user?.email) {
      setUserMenuOpen(false);
      return;
    }
    setSwitchingEmail(account.email);
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: account.email }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Gagal mengganti akun demo.");
      }
      await refreshAuth();
      setUserMenuOpen(false);
      showToast({
        message: `Berhasil beralih ke akun ${account.name}`,
        type: "success",
      });
      router.refresh();
    } catch (err: unknown) {
      showToast({
        message:
          err instanceof Error ? err.message : "Gagal mengganti akun demo.",
        type: "error",
      });
    } finally {
      setSwitchingEmail(null);
    }
  };

  if (loading || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--bg)] px-4 text-[var(--on-surface-variant)]">
        <Loader2 className="h-7 w-7 animate-spin text-[var(--primary)]" />
        <p className="text-sm font-medium">Memuat ruang kerja KelompokKu...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-[var(--bg)] text-[var(--on-surface)]">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between gap-2 border-b border-[var(--outline-variant)] bg-[var(--surface-low)] px-3 sm:px-6 md:h-16">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2.5">
          {mobileBackHref ? (
            <Link
              href={mobileBackHref}
              aria-label="Kembali"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[var(--on-surface)] transition-colors duration-150 hover:bg-[var(--surface-high)] md:hidden"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[var(--on-surface-variant)] transition-colors duration-150 hover:bg-[var(--surface-high)] md:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          )}

          <Link
            href="/"
            className={`${
              mobileBackHref ? "hidden md:inline-flex" : "inline-flex"
            } min-h-[44px] shrink-0 items-center gap-2.5 rounded-xl px-1.5 transition-colors duration-150 hover:bg-[var(--surface-high)]`}
          >
            <span className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1E8E3E] to-[#1A73E8] text-sm font-bold tracking-tight text-white">
              KK
            </span>
            <span
              className={`font-display font-bold tracking-tight text-[var(--on-surface)] ${
                breadcrumb
                  ? "hidden text-base lg:inline"
                  : "hidden text-base sm:inline"
              }`}
            >
              KelompokKu
            </span>
          </Link>

          {breadcrumb && (
            <div className="flex min-w-0 items-center gap-1.5">
              <ChevronRight
                className="hidden h-4 w-4 shrink-0 text-[var(--on-surface-variant)] md:block"
                aria-hidden="true"
              />
              <span
                title={breadcrumb}
                className="font-display truncate text-sm font-semibold text-[var(--on-surface)] sm:text-base"
              >
                {breadcrumb}
              </span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-pressed={darkMode}
            aria-label={
              darkMode ? "Aktifkan Mode Terang" : "Aktifkan Mode Gelap"
            }
            title={darkMode ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full border border-[var(--outline-variant)] bg-[var(--surface-high)] px-2.5 text-xs font-semibold text-[var(--on-surface)] transition-colors duration-150 hover:bg-[var(--surface-highest)] sm:px-3.5"
          >
            {darkMode ? (
              <>
                <Sun
                  className="h-4 w-4 shrink-0 text-[#F9AB00]"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Mode Terang</span>
              </>
            ) : (
              <>
                <Moon
                  className="h-4 w-4 shrink-0 text-[var(--on-surface-variant)]"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Mode Gelap</span>
              </>
            )}
          </button>

          {/* User Avatar & Demo Switcher */}
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              aria-label={`Menu akun ${user.name}`}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--outline-variant)] bg-[var(--surface)] p-1 pr-1.5 transition-colors duration-150 hover:bg-[var(--surface-high)]"
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: user.avatarColor }}
              >
                {user.initials}
              </span>
              <ChevronDown
                className="hidden h-3.5 w-3.5 text-[var(--on-surface-variant)] sm:block"
                aria-hidden="true"
              />
            </button>

            {userMenuOpen && (
              <div
                role="menu"
                className="animate-surface-enter absolute right-0 z-50 mt-2 w-72 max-w-[calc(100vw-1rem)] rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-high)] p-2 shadow-xl"
              >
                <div className="border-b border-[var(--outline-variant)] px-3 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ backgroundColor: user.avatarColor }}
                    >
                      {user.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="font-display truncate text-sm font-bold text-[var(--on-surface)]">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-[var(--on-surface-variant)]">
                        {user.email}
                      </p>
                      {user.nim && (
                        <p className="font-mono-tabular text-[11px] font-medium text-[var(--on-surface-variant)]">
                          NIM: {user.nim}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {demoAccounts.length > 0 && (
                  <div className="border-b border-[var(--outline-variant)] py-2">
                    <div className="flex items-center gap-1.5 px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--on-surface-variant)]">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ganti Akun Demo</span>
                    </div>
                    <div className="max-h-56 space-y-1 overflow-y-auto">
                      {demoAccounts.map((acc) => {
                        const isCurrent = acc.email === user.email;
                        const isSwitching = switchingEmail === acc.email;
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            disabled={Boolean(switchingEmail)}
                            onClick={() => void handleSwitchDemoAccount(acc)}
                            className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors duration-150 ${
                              isCurrent
                                ? "bg-[var(--secondary-container)] font-semibold text-[var(--on-secondary-container)]"
                                : "text-[var(--on-surface)] hover:bg-[var(--surface-highest)]"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                                style={{ backgroundColor: acc.avatarColor }}
                              >
                                {acc.initials}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-semibold">
                                  {acc.name}
                                </p>
                                <p className="font-mono-tabular truncate text-[11px] opacity-80">
                                  {acc.nim ?? acc.email}
                                </p>
                              </div>
                            </div>
                            {isSwitching ? (
                              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--primary)]" />
                            ) : isCurrent ? (
                              <Check className="h-4 w-4 shrink-0 text-[var(--primary)]" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      void logout();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-[var(--on-status-danger-container)] transition-colors duration-150 hover:bg-[var(--status-danger-container)]"
                  >
                    <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Keluar</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Body Layout: Desktop 240px Left Navigation Rail + Fluid Main Content */}
      <div className="flex w-full flex-1">
        <aside
          aria-label="Navigasi utama"
          className="hidden w-60 shrink-0 flex-col gap-1 border-r border-[var(--outline-variant)] bg-[var(--surface-low)] px-3 py-4 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`flex min-h-[44px] items-center gap-3 rounded-full px-4 py-2.5 text-sm transition-colors duration-150 ${
                  isActive
                    ? "bg-[var(--secondary-container)] font-semibold text-[var(--on-secondary-container)]"
                    : "font-medium text-[var(--on-surface-variant)] hover:bg-[var(--surface-high)] hover:text-[var(--on-surface)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="mt-auto rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-3.5">
            <p className="font-display text-xs font-bold text-[var(--on-surface)]">
              KelompokKu
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--on-surface-variant)]">
              Pantau PIC, tenggat waktu, dan kendala tugas kelompok secara transparan.
            </p>
          </div>
        </aside>

        <main className="min-w-0 flex-1 bg-[var(--bg)] pb-24 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      {!hideMobileBottomNav && (
        <nav
          aria-label="Navigasi bawah seluler"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[var(--outline-variant)] bg-[var(--surface-low)] md:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`flex min-h-[54px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] transition-colors duration-150 ${
                  isActive
                    ? "font-semibold text-[var(--primary)]"
                    : "font-medium text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]"
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    isActive
                      ? "bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                      : ""
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-[var(--scrim)] backdrop-blur-xs md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi seluler"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="animate-surface-enter flex h-full w-72 max-w-[85vw] flex-col border-r border-[var(--outline-variant)] bg-[var(--surface-low)] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--outline-variant)] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="font-display flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1E8E3E] to-[#1A73E8] text-sm font-bold text-white">
                  KK
                </span>
                <span className="font-display text-base font-bold text-[var(--on-surface)]">
                  KelompokKu
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-high)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 flex flex-col gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.key;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex min-h-[44px] items-center gap-3 rounded-full px-4 text-sm transition-colors ${
                      isActive
                        ? "bg-[var(--secondary-container)] font-semibold text-[var(--on-secondary-container)]"
                        : "font-medium text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
