"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  X,
} from "lucide-react";
import { DeadlineBadge } from "@/components/shared/DeadlineBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { UrgentTaskItemDTO } from "@/types/domain";

export interface UrgentTasksModalProps {
  open: boolean;
  onClose: () => void;
  tasks: UrgentTaskItemDTO[];
}

export function UrgentTasksModal({
  open,
  onClose,
  tasks,
}: UrgentTasksModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="urgent-modal-title"
      onClick={onClose}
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
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--status-danger-container)] text-[var(--on-status-danger-container)]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="urgent-modal-title"
                className="font-display tabular-nums truncate text-base font-bold text-[var(--on-surface)] sm:text-lg"
              >
                Harus Diselesaikan Segera ({tasks.length})
              </h2>
              <p className="truncate text-xs text-[var(--on-surface-variant)]">
                Sub-tugas belum ada PIC, memiliki kendala, atau tenggat &le; 48 jam
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar tugas mendesak"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[var(--on-surface-variant)] hover:bg-[var(--surface-highest)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[var(--status-success-border)] bg-[var(--status-success-container)]/50 p-8 text-center">
              <CheckCircle2
                className="h-8 w-8 text-[var(--on-status-success-container)]"
                aria-hidden="true"
              />
              <p className="font-display text-sm font-bold text-[var(--on-surface)]">
                Semua aman! Tidak ada sub-tugas mendesak saat ini.
              </p>
              <p className="text-xs text-[var(--on-surface-variant)]">
                Seluruh tugas sudah memiliki PIC dan tidak ada kendala kritis.
              </p>
            </div>
          ) : (
            tasks.map((task) => {
              const unassigned = !task.assignee;
              return (
                <div
                  key={task.id}
                  className={`rounded-xl p-4 transition-colors ${
                    unassigned
                      ? "border-2 border-dashed border-[var(--status-danger)] bg-[var(--status-danger-container)]/35"
                      : "border border-[var(--outline-variant)] bg-[var(--surface)]"
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-[var(--outline-variant)] bg-[var(--surface-low)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--on-surface-variant)]">
                          {task.projectTitle}
                        </span>
                        <StatusBadge
                          status={task.status}
                          hasBlocker={task.hasBlocker}
                          compact
                        />
                      </div>

                      <h3 className="text-sm font-bold text-[var(--on-surface)] sm:text-base">
                        {task.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <DeadlineBadge
                          dueDate={task.dueDate}
                          isDone={task.status === "DONE"}
                        />

                        {task.assignee ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--outline-variant)] bg-[var(--surface-low)] px-2.5 py-0.5 text-xs font-medium text-[var(--on-surface)]">
                            <span
                              className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                              style={{
                                backgroundColor: task.assignee.avatarColor,
                              }}
                            >
                              {task.assignee.initials}
                            </span>
                            <span>{task.assignee.name}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-2.5 py-0.5 text-xs font-bold text-[var(--on-status-danger-container)]">
                            <HelpCircle
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Belum Ada PIC</span>
                          </span>
                        )}
                      </div>

                      {task.blockerNote && (
                        <p className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-container)] px-3 py-2 text-xs font-medium text-[var(--on-status-warning-container)]">
                          Catatan: {task.blockerNote}
                        </p>
                      )}
                    </div>

                    <Link
                      href={`/projects/${task.projectId}?tab=subtasks`}
                      onClick={onClose}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--primary-container)] px-4 text-xs font-bold text-[var(--on-primary-container)] transition-colors hover:bg-[#1967D2]"
                    >
                      <span>Buka Sub-Tugas</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex justify-end rounded-b-2xl border-t border-[var(--outline-variant)] bg-[var(--surface-low)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--on-surface)] hover:bg-[var(--surface-highest)]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
