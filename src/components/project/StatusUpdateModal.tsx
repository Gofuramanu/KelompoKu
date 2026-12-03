"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  RefreshCw,
  SquareDashed,
  X,
} from "lucide-react";
import { useToast } from "@/components/shared/AppProviders";
import { STATUS_CONFIG } from "@/lib/status";
import type { SubTaskDTO, TaskStatus } from "@/types/domain";

export interface StatusUpdateModalProps {
  open: boolean;
  task: SubTaskDTO | null;
  projectId: string;
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
}

const STATUS_CARDS: Array<{
  status: TaskStatus;
  title: string;
  helper: string;
  selectedClass: string;
  badgeClass: string;
}> = [
  {
    status: "TODO",
    title: "Belum Mulai",
    helper: "Belum dikerjakan atau menunggu giliran.",
    selectedClass:
      "border-[var(--status-danger)] bg-[var(--status-danger-container)] text-[var(--on-status-danger-container)]",
    badgeClass:
      "border-[var(--status-danger-border)] bg-[var(--status-danger-container)] text-[var(--on-status-danger-container)]",
  },
  {
    status: "IN_PROGRESS",
    title: "Sedang Dikerjakan / Nyicil",
    helper: "Aktif dikerjakan oleh penanggung jawab.",
    selectedClass:
      "border-[var(--status-progress)] bg-[var(--status-progress-container)] text-[var(--on-status-progress-container)]",
    badgeClass:
      "border-[var(--status-progress-border)] bg-[var(--status-progress-container)] text-[var(--on-status-progress-container)]",
  },
  {
    status: "REVIEW_OR_BLOCKED",
    title: "Draf Selesai / Butuh Dicek",
    helper: "Siap ditinjau koordinator atau ada kendala.",
    selectedClass:
      "border-[var(--status-warning)] bg-[var(--status-warning-container)] text-[var(--on-status-warning-container)]",
    badgeClass:
      "border-[var(--status-warning-border)] bg-[var(--status-warning-container)] text-[var(--on-status-warning-container)]",
  },
  {
    status: "DONE",
    title: "Selesai Final — Siap Kumpul",
    helper: "Sudah tuntas & terverifikasi kelompok.",
    selectedClass:
      "border-[var(--status-success)] bg-[var(--status-success-container)] text-[var(--on-status-success-container)]",
    badgeClass:
      "border-[var(--status-success-border)] bg-[var(--status-success-container)] text-[var(--on-status-success-container)]",
  },
];

function renderCardIcon(status: TaskStatus, className: string) {
  switch (status) {
    case "TODO":
      return <SquareDashed className={className} aria-hidden="true" />;
    case "IN_PROGRESS":
      return <RefreshCw className={className} aria-hidden="true" />;
    case "REVIEW_OR_BLOCKED":
      return <AlertTriangle className={className} aria-hidden="true" />;
    case "DONE":
      return <CheckCircle2 className={className} aria-hidden="true" />;
  }
}

export function StatusUpdateModal({
  open,
  task,
  projectId,
  onClose,
  onUpdated,
}: StatusUpdateModalProps) {
  if (!open || !task) return null;

  return (
    <StatusUpdateModalContent
      key={`${task.id}-${task.updatedAt}`}
      task={task}
      projectId={projectId}
      onClose={onClose}
      onUpdated={onUpdated}
    />
  );
}

function StatusUpdateModalContent({
  task,
  projectId,
  onClose,
  onUpdated,
}: Omit<StatusUpdateModalProps, "open"> & { task: SubTaskDTO }) {
  const { showToast } = useToast();
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [hasBlocker, setHasBlocker] = useState(task.hasBlocker);
  const [blockerNote, setBlockerNote] = useState(task.blockerNote ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [submitting, onClose]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    const previousPayload = {
      status: task.status,
      hasBlocker: task.hasBlocker,
      blockerNote: task.blockerNote,
    };

    const nextHasBlocker = status === "DONE" ? false : hasBlocker;
    const nextNote = blockerNote.trim() || null;

    try {
      const res = await fetch(`/api/projects/${projectId}/subtasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          hasBlocker: nextHasBlocker,
          blockerNote: nextNote,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data?.error ?? "Gagal memperbarui status sub-tugas.");
        return;
      }

      await onUpdated();
      const targetTaskId = task.id;
      onClose();

      showToast({
        message: `Status diperbarui ke "${STATUS_CONFIG[status].label}"`,
        type: "success",
        undoAction: async () => {
          const undoRes = await fetch(
            `/api/projects/${projectId}/subtasks/${targetTaskId}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(previousPayload),
            }
          );
          if (undoRes.ok) {
            await onUpdated();
            showToast({
              message: "Perubahan status berhasil dibatalkan.",
              type: "info",
            });
          } else {
            showToast({
              message: "Gagal membatalkan perubahan status.",
              type: "error",
            });
          }
        },
      });
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat memperbarui status.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="status-update-modal-title"
        className="animate-surface-enter flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-[var(--outline-variant)] bg-[var(--surface)] shadow-xl sm:rounded-2xl"
      >
        {/* Mobile bottom-sheet drag handle */}
        <div
          className="flex shrink-0 justify-center bg-[var(--surface)] pt-2.5 pb-1 sm:hidden"
          aria-hidden="true"
        >
          <span className="h-1.5 w-10 rounded-full bg-[var(--outline-variant)]" />
        </div>

        {/* Sticky header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--outline-variant)] bg-[var(--surface)] px-5 py-3.5 sm:py-4">
          <div className="min-w-0 pr-2">
            <h2
              id="status-update-modal-title"
              className="font-display text-lg font-bold text-[var(--on-surface)]"
            >
              Ubah Status Sub-Tugas
            </h2>
            <p className="truncate text-xs font-medium text-[var(--on-surface-variant)]">
              {task.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Tutup modal ubah status"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[var(--on-surface-variant)] transition-colors duration-120 hover:bg-[var(--surface-highest)] hover:text-[var(--on-surface)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSave(e)}
          className="flex flex-1 flex-col overflow-y-auto"
        >
          <div className="flex-1 space-y-4 p-5">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-4 py-3 text-sm font-medium text-[var(--on-status-danger-container)]"
              >
                {errorMsg}
              </div>
            )}

            <div className="space-y-2" role="radiogroup" aria-label="Pilih status">
              {STATUS_CARDS.map((item) => {
                const selected = status === item.status;
                return (
                  <button
                    key={item.status}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setStatus(item.status);
                      if (item.status === "DONE") {
                        setHasBlocker(false);
                      }
                    }}
                    className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors duration-120 ${
                      selected
                        ? item.selectedClass
                        : "border-[var(--outline-variant)] bg-[var(--surface-low)] text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${item.badgeClass}`}
                      >
                        {renderCardIcon(item.status, "h-5 w-5")}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold">{item.title}</div>
                        <div
                          className={`text-xs ${
                            selected
                              ? "opacity-90"
                              : "text-[var(--on-surface-variant)]"
                          }`}
                        >
                          {item.helper}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                        selected
                          ? "border-current bg-[var(--surface)]"
                          : "border-[var(--outline-variant)] bg-[var(--surface)]"
                      }`}
                      aria-hidden="true"
                    >
                      {selected && <Check className="h-4 w-4 stroke-[2.5]" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-low)] p-3.5">
              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm font-semibold text-[var(--on-surface)]">
                <input
                  type="checkbox"
                  checked={hasBlocker}
                  disabled={status === "DONE"}
                  onChange={(e) => setHasBlocker(e.target.checked)}
                  className="h-5 w-5 rounded border-[var(--outline-variant)] text-[var(--primary-container)] focus:ring-[var(--primary)] disabled:opacity-50"
                />
                <span>Ada kendala / butuh bantuan kelompok</span>
              </label>

              <div className="space-y-1.5">
                <label
                  htmlFor="status-blocker-note"
                  className="block text-xs font-semibold text-[var(--on-surface-variant)]"
                >
                  Catatan Kendala / Progres (Opsional)
                </label>
                <textarea
                  id="status-blocker-note"
                  rows={3}
                  value={blockerNote}
                  onChange={(e) => setBlockerNote(e.target.value)}
                  placeholder="Contoh: Menunggu lampiran bukti wawancara P2 atau butuh review Bab 3..."
                  className="w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-high)] px-3.5 py-2.5 text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-variant)]/75 focus:border-[var(--primary)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Sticky docked footer */}
          <div className="sticky bottom-0 z-10 flex flex-col-reverse gap-2 border-t border-[var(--outline-variant)] bg-[var(--surface-low)] px-5 py-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--on-surface)] transition-colors duration-120 hover:bg-[var(--surface-high)] disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[var(--primary-container)] px-5 py-2.5 text-sm font-semibold text-[var(--on-primary-container)] transition-opacity duration-120 hover:opacity-95 disabled:opacity-60"
            >
              <span>{submitting ? "Menyimpan..." : "Simpan Status"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
