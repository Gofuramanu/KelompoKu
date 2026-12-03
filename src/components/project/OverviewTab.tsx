"use client";

import React, { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  MessageSquareText,
  Plus,
  UserCheck,
  Users,
} from "lucide-react";
import { DeadlineBadge } from "@/components/shared/DeadlineBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { getDeadlineMeta } from "@/lib/status";
import type { ProjectDetailDTO, SubTaskDTO } from "@/types/domain";

export interface OverviewTabProps {
  project: ProjectDetailDTO;
  currentUserId?: string;
  onOpenSubTasks: (assigneeFilter?: string) => void;
  onOpenAddModal: () => void;
  onEditStatus: (task: SubTaskDTO) => void;
  onOpenWhatsApp: () => void;
  onAssignTask: (taskId: string, assigneeId: string) => Promise<void>;
}

function formatActivityTime(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const diffMin = Math.floor((now.getTime() - d.getTime()) / 60_000);
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return "Kemarin";
  return `${diffDays} hari lalu`;
}

export function OverviewTab({
  project,
  currentUserId,
  onOpenSubTasks,
  onOpenAddModal,
  onEditStatus,
  onOpenWhatsApp,
  onAssignTask,
}: OverviewTabProps) {
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [selectedPics, setSelectedPics] = useState<Record<string, string>>({});

  const totalTasks = project.subTasks.length;
  const doneCount = project.subTasks.filter((t) => t.status === "DONE").length;
  const pct = totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0;

  const coordinator =
    project.members.find((m) => m.role === "LEADER") ?? project.members[0];

  const urgentTasks = project.subTasks.filter((task) => {
    if (task.status === "DONE") return false;
    const meta = getDeadlineMeta(task.dueDate, false);
    return (
      !task.assigneeId ||
      task.hasBlocker ||
      task.status === "REVIEW_OR_BLOCKED" ||
      meta.urgency === "overdue" ||
      meta.urgency === "today" ||
      meta.urgency === "h1"
    );
  });

  const unassignedUrgentCount = urgentTasks.filter(
    (t) => t.assigneeId === null
  ).length;

  const attentionTasks = project.subTasks.filter(
    (task) =>
      task.status !== "DONE" &&
      (task.assigneeId === null ||
        task.hasBlocker ||
        task.status === "REVIEW_OR_BLOCKED")
  );

  const handleQuickAssign = async (taskId: string, userId: string) => {
    if (!userId) return;
    setAssigningId(taskId);
    try {
      await onAssignTask(taskId, userId);
    } finally {
      setAssigningId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section
        aria-label="Ringkasan Proyek"
        className="overflow-hidden rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)]"
      >
        <div
          className="relative min-h-[192px] p-5 sm:p-6"
          style={
            !project.bannerImage
              ? { backgroundColor: project.bannerColor || "#1967D2" }
              : undefined
          }
        >
          {project.bannerImage && (
            <img
              src={project.bannerImage}
              alt={`Foto sampul ${project.title}`}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/35"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-2.5 text-white">
              <div className="flex flex-wrap items-center gap-2">
                {project.courseCode && (
                  <span className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur-xs">
                    {project.courseCode}
                  </span>
                )}
                <span className="font-mono-tabular inline-flex items-center rounded-full bg-black/45 px-2.5 py-0.5 text-xs font-semibold text-white">
                  Kode: {project.joinCode}
                </span>
                {project.archived && (
                  <span className="inline-flex items-center rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-container)] px-2.5 py-0.5 text-xs font-bold text-[var(--on-status-warning-container)]">
                    Diarsipkan
                  </span>
                )}
              </div>

              <div>
                <h1 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                  {project.title}
                </h1>
                <p className="mt-0.5 text-sm text-white/90">{project.subtitle}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs sm:text-sm">
                <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 font-medium text-white">
                  <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{project.members.length} Anggota</span>
                </span>
                {coordinator && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 font-medium text-white">
                    <UserCheck
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Koordinator: {coordinator.user.name}</span>
                  </span>
                )}
                <span className="inline-flex items-center rounded-full border border-[var(--outline-variant)] bg-[var(--surface)] px-3 py-1">
                  <DeadlineBadge
                    dueDate={project.mainDeadline}
                    isDone={totalTasks > 0 && doneCount === totalTasks}
                  />
                </span>
              </div>
            </div>

            <div className="hidden shrink-0 sm:block">
              <button
                type="button"
                onClick={onOpenWhatsApp}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[var(--status-success-border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-bold text-[var(--on-status-success-container)] transition-colors duration-120 hover:bg-[var(--status-success-container)]"
              >
                <MessageSquareText
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>Salin Ringkasan ke WA</span>
              </button>
            </div>
          </div>
        </div>

        {/* Total Progress Bar (R-06) */}
        <div className="border-t border-[var(--outline-variant)] bg-[var(--surface)] px-5 py-4 sm:px-6">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="tabular-nums text-sm font-bold text-[var(--on-surface)]">
              Progres Keseluruhan: {doneCount} / {totalTasks} Sub-Tugas Selesai (
              {pct}%)
            </span>
            <span className="tabular-nums text-xs font-medium text-[var(--on-surface-variant)]">
              {totalTasks - doneCount === 0 && totalTasks > 0
                ? "Semua sub-tugas tuntas!"
                : `${totalTasks - doneCount} sub-tugas tersisa`}
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progres keseluruhan sub-tugas"
            className="h-3 w-full overflow-hidden rounded-full bg-[var(--surface-highest)]"
          >
            <div
              className="h-full rounded-full bg-[var(--status-success)] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="mt-3 sm:hidden">
            <button
              type="button"
              onClick={onOpenWhatsApp}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[var(--status-success-border)] bg-[var(--status-success-container)] px-4 py-2 text-sm font-bold text-[var(--on-status-success-container)] transition-opacity duration-120 hover:opacity-90"
            >
              <MessageSquareText
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>Salin Ringkasan ke WA</span>
            </button>
          </div>
        </div>
      </section>

      {/* Mobile Urgent Summary Callout (M2) */}
      {urgentTasks.length > 0 && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-[var(--status-warning-border)] bg-[var(--status-warning-container)] p-3.5 text-[var(--on-status-warning-container)] lg:hidden"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1 text-xs sm:text-sm">
            <p className="tabular-nums font-bold">
              {urgentTasks.length} tugas mendesak / perlu perhatian
              {unassignedUrgentCount > 0
                ? ` (${unassignedUrgentCount} belum ada PIC)`
                : ""}
            </p>
            <p className="mt-0.5 opacity-90">
              Segera tetapkan PIC atau perbarui progres sebelum tenggat utama.
            </p>
          </div>
        </div>
      )}

      {/* Desktop 2-col / Mobile stacked */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Panel: Mendesak & Mendatang (R-05) */}
        <section
          aria-labelledby="urgent-panel-heading"
          className="flex flex-col rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-5 lg:col-span-5"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle
                className="h-5 w-5 shrink-0 text-[var(--status-danger)]"
                aria-hidden="true"
              />
              <h2
                id="urgent-panel-heading"
                className="font-display text-base font-bold text-[var(--on-surface)]"
              >
                Mendesak &amp; Mendatang
              </h2>
            </div>
            <span className="tabular-nums rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-2.5 py-0.5 text-xs font-bold text-[var(--on-status-danger-container)]">
              {urgentTasks.length} Item
            </span>
          </div>

          {urgentTasks.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-low)] px-4 py-8 text-center">
              <CheckCircle2
                className="mb-2 h-8 w-8 text-[var(--status-success)]"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[var(--on-surface)]">
                Tidak ada tugas mendesak saat ini
              </p>
              <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
                Semua tugas memiliki PIC dan tidak ada tenggat H-1 / kendala.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {urgentTasks.map((task) => {
                const isUnassigned = task.assigneeId === null;
                return (
                  <li
                    key={task.id}
                    className={`rounded-xl p-3.5 transition-colors duration-120 ${
                      isUnassigned
                        ? "border-2 border-dashed border-[var(--status-danger)] bg-[var(--status-danger-container)]/35"
                        : "border border-[var(--outline-variant)] bg-[var(--surface-low)]"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-[var(--on-surface)]">
                        {task.title}
                      </p>
                      <StatusBadge
                        status={task.status}
                        hasBlocker={task.hasBlocker}
                        compact
                        onClick={() => onEditStatus(task)}
                      />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <DeadlineBadge dueDate={task.dueDate} />
                      {isUnassigned ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-2 py-0.5 text-xs font-bold text-[var(--on-status-danger-container)]">
                          <HelpCircle
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Belum Ada PIC</span>
                        </span>
                      ) : (
                        task.assignee && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--on-surface-variant)]">
                            <span
                              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                              style={{
                                backgroundColor: task.assignee.avatarColor,
                              }}
                              aria-hidden="true"
                            >
                              {task.assignee.initials}
                            </span>
                            <span>{task.assignee.name}</span>
                          </span>
                        )
                      )}
                    </div>

                    {task.blockerNote && (
                      <p className="mt-2 rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-container)] px-2.5 py-1.5 text-xs font-medium text-[var(--on-status-warning-container)]">
                        Catatan: {task.blockerNote}
                      </p>
                    )}

                    {isUnassigned && currentUserId && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={assigningId === task.id}
                          onClick={() =>
                            void handleQuickAssign(task.id, currentUserId)
                          }
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--primary)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--primary)] transition-colors duration-120 hover:bg-[var(--secondary-container)] disabled:opacity-60"
                        >
                          <UserCheck
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>
                            {assigningId === task.id
                              ? "Menetapkan..."
                              : "Ambil Tugas Ini"}
                          </span>
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <div className="mt-4 border-t border-[var(--outline-variant)] pt-3">
            <button
              type="button"
              onClick={() => onOpenSubTasks("ALL")}
              className="inline-flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold text-[var(--primary)] transition-colors duration-120 hover:bg-[var(--secondary-container)]"
            >
              <span>Lihat semua sub-tugas</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Right Panel: Quick Action Bar + Attention Tasks + Activity Feed */}
        <div className="space-y-6 lg:col-span-7">
          {/* Quick Action Bar */}
          <section
            aria-label="Aksi Cepat Proyek"
            className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-4"
          >
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--primary-container)] px-4 py-2.5 text-sm font-semibold text-[var(--on-primary-container)] transition-opacity duration-120 hover:opacity-95 sm:flex-none"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Tambah Sub-Tugas</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenSubTasks("ALL")}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-low)] px-4 py-2.5 text-sm font-semibold text-[var(--on-surface)] transition-colors duration-120 hover:bg-[var(--surface-high)] sm:flex-none"
            >
              <span>Buka Papan Sub-Tugas</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </section>

          {/* Highlighted Unassigned / Blocked Tasks with 1-click actions */}
          {attentionTasks.length > 0 && (
            <section
              aria-labelledby="attention-tasks-heading"
              className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-5"
            >
              <h2
                id="attention-tasks-heading"
                className="font-display mb-3 text-base font-bold text-[var(--on-surface)]"
              >
                Perlu Tindakan Segera (Tanpa PIC / Kendala)
              </h2>
              <div className="space-y-3">
                {attentionTasks.map((task) => {
                  const isUnassigned = task.assigneeId === null;
                  const fallbackPic =
                    selectedPics[task.id] ??
                    currentUserId ??
                    project.members[0]?.userId ??
                    "";
                  return (
                    <div
                      key={task.id}
                      className={`rounded-xl p-3.5 ${
                        isUnassigned
                          ? "border-2 border-dashed border-[var(--status-danger)] bg-[var(--status-danger-container)]/35"
                          : "border border-[var(--status-warning-border)] bg-[var(--status-warning-container)]/50"
                      }`}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {isUnassigned && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-2 py-0.5 text-xs font-bold text-[var(--on-status-danger-container)]">
                                <HelpCircle
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                <span>Belum Ada PIC</span>
                              </span>
                            )}
                            <span className="text-sm font-semibold text-[var(--on-surface)]">
                              {task.title}
                            </span>
                          </div>
                          {task.blockerNote && (
                            <p className="text-xs text-[var(--on-status-warning-container)]">
                              {task.blockerNote}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {isUnassigned && project.members.length > 0 && (
                            <div className="flex items-center gap-2">
                              <select
                                aria-label={`Pilih PIC untuk ${task.title}`}
                                value={fallbackPic}
                                onChange={(e) =>
                                  setSelectedPics((prev) => ({
                                    ...prev,
                                    [task.id]: e.target.value,
                                  }))
                                }
                                className="min-h-[44px] rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-high)] px-2.5 text-xs font-medium text-[var(--on-surface)]"
                              >
                                {project.members.map((m) => (
                                  <option key={m.id} value={m.userId}>
                                    {m.user.name}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                disabled={assigningId === task.id || !fallbackPic}
                                onClick={() =>
                                  void handleQuickAssign(task.id, fallbackPic)
                                }
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--primary-container)] px-3.5 py-2 text-xs font-semibold text-[var(--on-primary-container)] transition-opacity duration-120 hover:opacity-95 disabled:opacity-60"
                              >
                                <span>
                                  {assigningId === task.id
                                    ? "Menyimpan..."
                                    : "Tugaskan"}
                                </span>
                              </button>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => onEditStatus(task)}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--on-surface)] transition-colors duration-120 hover:bg-[var(--surface-high)]"
                          >
                            <span>Ubah Status</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Activity Feed */}
          <section
            aria-labelledby="activity-feed-heading"
            className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-5"
          >
            <div className="mb-4 flex items-center gap-2">
              <Activity
                className="h-5 w-5 shrink-0 text-[var(--primary)]"
                aria-hidden="true"
              />
              <h2
                id="activity-feed-heading"
                className="font-display text-base font-bold text-[var(--on-surface)]"
              >
                Aktivitas Terbaru Kelompok
              </h2>
            </div>

            {project.activities.length === 0 ? (
              <p className="rounded-xl bg-[var(--surface-low)] p-4 text-sm text-[var(--on-surface-variant)]">
                Belum ada aktivitas tercatat di proyek ini.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--outline-variant)]">
                {project.activities.slice(0, 12).map((act) => (
                  <li
                    key={act.id}
                    className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <span
                      className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{
                        backgroundColor: act.actor?.avatarColor ?? "#595959",
                      }}
                      aria-hidden="true"
                    >
                      {act.actor?.initials ?? "S"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-[var(--on-surface)]">
                        {act.message}
                      </p>
                      <p className="tabular-nums mt-0.5 text-xs text-[var(--on-surface-variant)]">
                        {formatActivityTime(act.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
