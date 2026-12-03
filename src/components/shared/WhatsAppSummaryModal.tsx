"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Copy, Loader2, MessageCircle, X } from "lucide-react";
import { generateWhatsAppSummary } from "@/lib/status";
import { useToast } from "@/components/shared/AppProviders";
import type { ProjectDetailDTO, ProjectSummaryDTO } from "@/types/domain";

export interface WhatsAppSummaryModalProps {
  open: boolean;
  onClose: () => void;
  project?: ProjectDetailDTO | null;
  projects?: ProjectSummaryDTO[];
}

export function WhatsAppSummaryModal({
  open,
  onClose,
  project = null,
  projects = [],
}: WhatsAppSummaryModalProps) {
  const { showToast } = useToast();
  const [selectedId, setSelectedId] = useState<string>("");
  const [fetchedState, setFetchedState] = useState<{
    id: string;
    project: ProjectDetailDTO | null;
    error: string | null;
  }>({ id: "", project: null, error: null });
  const [copied, setCopied] = useState(false);

  const selectableProjects = useMemo(() => {
    if (projects.length === 0) return [];
    const active = projects.filter((p) => !p.archived);
    return active.length > 0 ? active : projects;
  }, [projects]);

  const effectiveSelectedId = useMemo(() => {
    if (project) return project.id;
    if (selectedId && selectableProjects.some((p) => p.id === selectedId)) {
      return selectedId;
    }
    return selectableProjects[0]?.id ?? "";
  }, [project, selectedId, selectableProjects]);

  useEffect(() => {
    if (!open || project || !effectiveSelectedId) return;

    let cancelled = false;

    fetch(`/api/projects/${effectiveSelectedId}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Gagal memuat ringkasan proyek.");
        }
        const data = await res.json();
        if (!cancelled) {
          setFetchedState({
            id: effectiveSelectedId,
            project: data.project ?? null,
            error: null,
          });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setFetchedState({
            id: effectiveSelectedId,
            project: null,
            error:
              err instanceof Error ? err.message : "Gagal memuat ringkasan.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, project, effectiveSelectedId]);

  const handleClose = () => {
    setCopied(false);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCopied(false);
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const loadingProject = Boolean(
    open &&
      !project &&
      effectiveSelectedId &&
      fetchedState.id !== effectiveSelectedId
  );
  const fetchError =
    !project && fetchedState.id === effectiveSelectedId
      ? fetchedState.error
      : null;
  const activeDetail =
    project ??
    (fetchedState.id === effectiveSelectedId ? fetchedState.project : null);

  const summaryText = useMemo(() => {
    if (!activeDetail) return "";
    return generateWhatsAppSummary(activeDetail);
  }, [activeDetail]);

  const handleCopy = async () => {
    if (!summaryText) return;
    let success = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(summaryText);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = summaryText;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        success = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        success = false;
      }
    }

    if (success) {
      setCopied(true);
      showToast({
        message: "Ringkasan WhatsApp tersalin ke clipboard!",
        type: "success",
      });
      setTimeout(() => setCopied(false), 2500);
    } else {
      showToast({
        message: "Tidak dapat menyalin otomatis, silakan salin teks secara manual.",
        type: "warning",
      });
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-modal-title"
      onClick={handleClose}
    >
      <div
        className="animate-surface-enter flex max-h-[90vh] w-full max-w-2xl flex-col rounded-t-2xl border border-[var(--outline-variant)] bg-[var(--surface-high)] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-3 sm:hidden" aria-hidden="true">
          <div className="mx-auto h-1 w-10 rounded-full bg-[var(--outline)]/40" />
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-[var(--outline-variant)] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--status-success-container)] text-[var(--on-status-success-container)]">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="wa-modal-title"
                className="font-display truncate text-base font-bold text-[var(--on-surface)] sm:text-lg"
              >
                Ringkasan Grup WhatsApp
              </h2>
              <p className="truncate text-xs text-[var(--on-surface-variant)]">
                Format siap kirim ke grup kelas / kelompok untuk pantau progres & kendala
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup ringkasan WhatsApp"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[var(--on-surface-variant)] transition-colors hover:bg-[var(--surface-highest)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {!project && selectableProjects.length > 0 && (
            <div className="mb-4">
              <label
                htmlFor="wa-project-select"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[var(--on-surface-variant)]"
              >
                Pilih Proyek Kelompok
              </label>
              <div className="flex flex-wrap gap-2">
                {selectableProjects.map((p) => {
                  const isActive = p.id === effectiveSelectedId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(p.id);
                        setCopied(false);
                      }}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
                        isActive
                          ? "border-[var(--primary)] bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                          : "border-[var(--outline-variant)] bg-[var(--surface)] text-[var(--on-surface)] hover:bg-[var(--surface-highest)]"
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: p.bannerColor || "#1967D2" }}
                        aria-hidden="true"
                      />
                      <span className="max-w-[220px] truncate">{p.title}</span>
                    </button>
                  );
                })}
              </div>
              <select
                id="wa-project-select"
                value={effectiveSelectedId}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  setCopied(false);
                }}
                className="sr-only"
                aria-label="Pilih proyek untuk ringkasan WhatsApp"
              >
                {selectableProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {loadingProject ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-lowest)] p-6 text-sm text-[var(--on-surface-variant)]">
              <Loader2 className="h-6 w-6 animate-spin text-[var(--primary)]" />
              <span>Menyusun ringkasan progres proyek...</span>
            </div>
          ) : fetchError ? (
            <div className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] p-4 text-sm text-[var(--on-status-danger-container)]">
              {fetchError}
            </div>
          ) : activeDetail ? (
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="tabular-nums text-xs font-semibold text-[var(--on-surface-variant)]">
                  Pratinjau Pesan ({activeDetail.subTasks.length} sub-tugas)
                </span>
                <span className="text-xs text-[var(--on-surface-variant)]">
                  Kode:{" "}
                  <strong className="font-mono-tabular text-[var(--on-surface)]">
                    {activeDetail.joinCode}
                  </strong>
                </span>
              </div>
              <textarea
                readOnly
                value={summaryText}
                rows={12}
                aria-label="Teks ringkasan WhatsApp"
                className="font-mono-tabular w-full rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-lowest)] p-3.5 text-xs leading-relaxed text-[var(--on-surface)] focus:border-[var(--primary)] focus:outline-none sm:text-sm"
              />
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-lowest)] p-6 text-center text-sm text-[var(--on-surface-variant)]">
              Belum ada proyek aktif yang dapat diringkas.
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 rounded-b-2xl border-t border-[var(--outline-variant)] bg-[var(--surface-low)] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--on-surface)] transition-colors hover:bg-[var(--surface-highest)]"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            disabled={!summaryText || loadingProject}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              copied
                ? "bg-[#1E8E3E] text-white hover:bg-[#137333]"
                : "bg-[var(--primary-container)] text-[var(--on-primary-container)] hover:bg-[#1967D2]"
            }`}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Salin Teks ke Clipboard</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
