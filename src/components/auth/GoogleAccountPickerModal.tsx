"use client";

import React, { useEffect } from "react";
import { Loader2, X } from "lucide-react";
import type { UserDTO } from "@/types/domain";

export interface GoogleAccountPickerModalProps {
  open: boolean;
  onClose: () => void;
  accounts: UserDTO[];
  onSelectAccount: (account: UserDTO) => Promise<void> | void;
  loadingEmail?: string | null;
}

const FALLBACK_DEMO_ACCOUNTS: UserDTO[] = [
  {
    id: "demo-raka",
    name: "Raka Pratama",
    email: "raka.240511@student.uny.ac.id",
    nim: "24051130088",
    avatarColor: "#1A73E8",
    initials: "RP",
  },
  {
    id: "demo-dina",
    name: "Dina Maharani",
    email: "dina.240511@student.uny.ac.id",
    nim: "24051130093",
    avatarColor: "#1E8E3E",
    initials: "DM",
  },
  {
    id: "demo-budi",
    name: "Budi Santoso",
    email: "budi.240511@student.uny.ac.id",
    nim: "24051130097",
    avatarColor: "#E37400",
    initials: "BS",
  },
  {
    id: "demo-siti",
    name: "Siti Rahmawati",
    email: "siti.240511@student.uny.ac.id",
    nim: "24051130103",
    avatarColor: "#007B83",
    initials: "SR",
  },
  {
    id: "demo-andi",
    name: "Andi Wijaya",
    email: "andi.240511@student.uny.ac.id",
    nim: "24051130110",
    avatarColor: "#8E24AA",
    initials: "AW",
  },
];

export function GoogleAccountPickerModal({
  open,
  onClose,
  accounts,
  onSelectAccount,
  loadingEmail = null,
}: GoogleAccountPickerModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loadingEmail) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, loadingEmail, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-picker-title"
      onClick={() => {
        if (!loadingEmail) onClose();
      }}
    >
      <div
        className="animate-surface-enter w-full max-w-md rounded-t-2xl border border-[var(--outline-variant)] bg-[var(--surface-high)] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-3 sm:hidden" aria-hidden="true">
          <div className="mx-auto h-1 w-10 rounded-full bg-[var(--outline)]/40" />
        </div>

        <div className="flex items-center justify-between border-b border-[var(--outline-variant)] px-5 py-4">
          <div className="flex items-center gap-3">
            <svg
              className="h-6 w-6 shrink-0"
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
            <div>
              <h2
                id="google-picker-title"
                className="font-display text-base font-bold text-[var(--on-surface)]"
              >
                Pilih Akun Simulasi Kampus
              </h2>
              <p className="text-xs text-[var(--on-surface-variant)]">
                Mode Uji Coba 1-Klik (Raka, Dina, Budi, Siti, Andi)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(loadingEmail)}
            aria-label="Tutup pemilih akun Google"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[var(--on-surface-variant)] transition-colors hover:bg-[var(--surface-highest)] disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[60vh] divide-y divide-[var(--outline-variant)] overflow-y-auto px-2 py-2">
          {(accounts.length > 0 ? accounts : FALLBACK_DEMO_ACCOUNTS).map(
            (account) => {
              const isLoading = loadingEmail === account.email;
              return (
                <button
                  key={account.id}
                  type="button"
                  disabled={Boolean(loadingEmail)}
                  onClick={() => void onSelectAccount(account)}
                  className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--surface-highest)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ backgroundColor: account.avatarColor }}
                      aria-hidden="true"
                    >
                      {account.initials}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[var(--on-surface)]">
                          {account.name}
                        </span>
                        {account.nim && (
                          <span className="font-mono-tabular rounded-full border border-[var(--outline-variant)] bg-[var(--surface-low)] px-2 py-0.5 text-[11px] font-medium text-[var(--on-surface-variant)]">
                            {account.nim}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-[var(--on-surface-variant)]">
                        {account.email}
                      </p>
                    </div>
                  </div>
                  {isLoading && (
                    <Loader2
                      className="h-4 w-4 shrink-0 animate-spin text-[var(--primary)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            }
          )}
        </div>

        <div className="flex items-center justify-between gap-2 rounded-b-2xl border-t border-[var(--outline-variant)] bg-[var(--surface-low)] px-5 py-3">
          <span className="text-xs text-[var(--on-surface-variant)]">
            Simulasi Akun Demo KelompokKu
          </span>
          <button
            type="button"
            onClick={onClose}
            disabled={Boolean(loadingEmail)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--on-surface)] hover:bg-[var(--surface-highest)]"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
