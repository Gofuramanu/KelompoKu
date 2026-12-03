"use client";

import React, { useEffect, useState } from "react";
import { FolderPlus, KeyRound, Loader2, X } from "lucide-react";
import { BANNER_PRESETS } from "@/lib/status";
import { useToast } from "@/components/shared/AppProviders";

export interface CreateOrJoinProjectModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (projectId?: string) => Promise<void> | void;
  defaultTab?: "create" | "join";
}

function getDefaultDeadlineLocal(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  d.setHours(23, 59, 0, 0);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function CreateOrJoinModalInner({
  onClose,
  onSuccess,
  defaultTab,
}: Omit<CreateOrJoinProjectModalProps, "open">) {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"create" | "join">(defaultTab ?? "create");

  // Create form state
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [mainDeadline, setMainDeadline] = useState(getDefaultDeadlineLocal);
  const [bannerColor, setBannerColor] = useState<string>(BANNER_PRESETS[0]);

  // Join form state
  const [joinCode, setJoinCode] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [submitting, onClose]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!title.trim() || !subtitle.trim()) {
      setErrorMsg("Judul proyek dan nama kelompok wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const isoDeadline = new Date(mainDeadline).toISOString();
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          subtitle: subtitle.trim(),
          courseCode: courseCode.trim() || undefined,
          mainDeadline: isoDeadline,
          bannerColor,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Gagal membuat proyek baru.");
      }

      showToast({
        message: `Proyek "${data.project?.title ?? title.trim()}" berhasil dibuat!`,
        type: "success",
      });
      await onSuccess(data.project?.id);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal membuat proyek baru."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!joinCode.trim()) {
      setErrorMsg("Masukkan kode undangan proyek terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/projects/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          joinCode: joinCode.trim().toUpperCase(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Kode proyek tidak ditemukan.");
      }

      showToast({
        message: `Berhasil bergabung ke "${data.projectTitle}"`,
        type: "success",
      });
      await onSuccess(data.projectId);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal bergabung ke proyek."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-join-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="animate-surface-enter flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-2xl border border-[var(--outline-variant)] bg-[var(--surface-high)] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-3 sm:hidden" aria-hidden="true">
          <div className="mx-auto h-1 w-10 rounded-full bg-[var(--outline)]/40" />
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-[var(--outline-variant)] px-5 py-4">
          <h2
            id="create-join-title"
            className="font-display text-base font-bold text-[var(--on-surface)] sm:text-lg"
          >
            Tambahkan Proyek Kelompok
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Tutup modal proyek"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-highest)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-2 border-b border-[var(--outline-variant)] bg-[var(--surface-low)] px-5 py-3">
          <button
            type="button"
            onClick={() => {
              setTab("create");
              setErrorMsg(null);
            }}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-3 text-sm font-semibold transition-colors ${
              tab === "create"
                ? "border-[var(--primary)] bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                : "border-[var(--outline-variant)] bg-[var(--surface)] text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]"
            }`}
          >
            <FolderPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Buat Proyek Baru</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("join");
              setErrorMsg(null);
            }}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-3 text-sm font-semibold transition-colors ${
              tab === "join"
                ? "border-[var(--primary)] bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                : "border-[var(--outline-variant)] bg-[var(--surface)] text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]"
            }`}
          >
            <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Gabung via Kode</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-3.5 py-2.5 text-sm font-medium text-[var(--on-status-danger-container)]"
            >
              {errorMsg}
            </div>
          )}

          {tab === "create" ? (
            <form
              id="create-project-form"
              onSubmit={(e) => void handleCreateSubmit(e)}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="proj-title"
                  className="mb-1.5 block text-sm font-semibold text-[var(--on-surface)]"
                >
                  Judul Proyek <span className="text-[var(--status-danger)]">*</span>
                </label>
                <input
                  id="proj-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: INF60245 - Proyek Basis Data"
                  className="min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-lowest)] px-3.5 text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-variant)]/70 focus:border-[var(--primary)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="proj-subtitle"
                  className="mb-1.5 block text-sm font-semibold text-[var(--on-surface)]"
                >
                  Nama Kelompok & Mata Kuliah{" "}
                  <span className="text-[var(--status-danger)]">*</span>
                </label>
                <input
                  id="proj-subtitle"
                  type="text"
                  required
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Contoh: Kelompok 3 • Semester 5 TI"
                  className="min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-lowest)] px-3.5 text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-variant)]/70 focus:border-[var(--primary)] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="proj-course"
                    className="mb-1.5 block text-sm font-semibold text-[var(--on-surface)]"
                  >
                    Kode Mata Kuliah (Opsional)
                  </label>
                  <input
                    id="proj-course"
                    type="text"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    placeholder="Contoh: INF60245"
                    className="font-mono-tabular min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-lowest)] px-3.5 text-sm text-[var(--on-surface)] placeholder:font-sans placeholder:text-[var(--on-surface-variant)]/70 focus:border-[var(--primary)] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="proj-deadline"
                    className="mb-1.5 block text-sm font-semibold text-[var(--on-surface)]"
                  >
                    Deadline Utama{" "}
                    <span className="text-[var(--status-danger)]">*</span>
                  </label>
                  <input
                    id="proj-deadline"
                    type="datetime-local"
                    required
                    value={mainDeadline}
                    onChange={(e) => setMainDeadline(e.target.value)}
                    className="tabular-nums min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-lowest)] px-3 text-sm text-[var(--on-surface)] focus:border-[var(--primary)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="mb-2 block text-sm font-semibold text-[var(--on-surface)]">
                  Warna Sampul Classroom
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {BANNER_PRESETS.map((color) => {
                    const selected = bannerColor === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setBannerColor(color)}
                        aria-label={`Pilih warna sampul ${color}`}
                        aria-pressed={selected}
                        className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-2 transition-transform ${
                          selected
                            ? "scale-105 border-[var(--on-surface)] ring-2 ring-[var(--primary)] ring-offset-1"
                            : "border-transparent hover:scale-105"
                        }`}
                        style={{ backgroundColor: color }}
                      >
                        {selected && (
                          <span className="h-2.5 w-2.5 rounded-full bg-white" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </form>
          ) : (
            <form
              id="join-project-form"
              onSubmit={(e) => void handleJoinSubmit(e)}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="proj-join-code"
                  className="mb-1.5 block text-sm font-semibold text-[var(--on-surface)]"
                >
                  Kode Undangan Proyek{" "}
                  <span className="text-[var(--status-danger)]">*</span>
                </label>
                <input
                  id="proj-join-code"
                  type="text"
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: IMK-K3-2026"
                  className="font-mono-tabular min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-lowest)] px-3.5 text-sm font-bold uppercase tracking-wider text-[var(--on-surface)] placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-[var(--on-surface-variant)]/70 focus:border-[var(--primary)] focus:outline-none"
                />
                <p className="mt-2 text-xs text-[var(--on-surface-variant)]">
                  Minta kode proyek dari Ketua kelompok Anda di menu Setelan Proyek.
                </p>
              </div>

              <div className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-lowest)] p-3">
                <p className="mb-2 text-xs font-semibold text-[var(--on-surface-variant)]">
                  Contoh kode proyek demo:
                </p>
                <div className="flex flex-wrap gap-2">
                  {["IMK-K3-2026", "WEB-K2-2026", "MSI-K4-2026"].map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setJoinCode(code)}
                      className="font-mono-tabular inline-flex min-h-[44px] items-center rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-3 text-xs font-bold text-[var(--primary)] hover:bg-[var(--secondary-container)] hover:text-[var(--on-secondary-container)]"
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 rounded-b-2xl border-t border-[var(--outline-variant)] bg-[var(--surface-low)] px-5 py-3.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--on-surface)] hover:bg-[var(--surface-highest)]"
          >
            Batal
          </button>
          <button
            type="submit"
            form={tab === "create" ? "create-project-form" : "join-project-form"}
            disabled={submitting}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[var(--primary-container)] px-5 text-sm font-semibold text-[var(--on-primary-container)] transition-colors hover:bg-[#1967D2] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>{tab === "create" ? "Buat Proyek" : "Gabung Sekarang"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function CreateOrJoinProjectModal({
  open,
  onClose,
  onSuccess,
  defaultTab = "create",
}: CreateOrJoinProjectModalProps) {
  if (!open) return null;
  return (
    <CreateOrJoinModalInner
      key={defaultTab}
      onClose={onClose}
      onSuccess={onSuccess}
      defaultTab={defaultTab}
    />
  );
}
