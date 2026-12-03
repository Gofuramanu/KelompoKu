"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  ExternalLink,
  HelpCircle,
  LayoutGrid,
  ListChecks,
  Plus,
  Trash2,
  UserPlus,
} from "lucide-react";
import { DeadlineBadge } from "@/components/shared/DeadlineBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { getDeadlineMeta, STATUS_CONFIG } from "@/lib/status";
import type { ProjectDetailDTO, SubTaskDTO, TaskStatus } from "@/types/domain";

export interface SubTasksTabProps {
  project: ProjectDetailDTO;
  assigneeFilter: string; // "ALL" | "UNASSIGNED" | userId
  onChangeAssigneeFilter: (filter: string) => void;
  onOpenAddModal: () => void;
  onEditStatus: (task: SubTaskDTO) => void;
  onQuickAddTask: (payload: {
    title: string;
    assigneeId: string | null;
    dueDate: string;
  }) => Promise<boolean>;
  onAssignTask: (taskId: string, assigneeId: string | null) => Promise<void>;
  onDeleteTask: (task: SubTaskDTO) => void;
}

type ViewMode = "list" | "board" | "deadline";

const BOARD_STATUSES: TaskStatus[] = [
  "TODO",
  "IN_PROGRESS",
  "REVIEW_OR_BLOCKED",
  "DONE",
];

const BOARD_HEADER_CLASSES: Record<TaskStatus, string> = {
  TODO: "border-[var(--status-danger-border)] bg-[var(--status-danger-container)] text-[var(--on-status-danger-container)]",
  IN_PROGRESS:
    "border-[var(--status-progress-border)] bg-[var(--status-progress-container)] text-[var(--on-status-progress-container)]",
  REVIEW_OR_BLOCKED:
    "border-[var(--status-warning-border)] bg-[var(--status-warning-container)] text-[var(--on-status-warning-container)]",
  DONE: "border-[var(--status-success-border)] bg-[var(--status-success-container)] text-[var(--on-status-success-container)]",
};

function getDefaultH3Iso(): string {
  const now = new Date();
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 3,
    23,
    59,
    0,
    0
  );
  return target.toISOString();
}

function getDocLabel(url: string): string {
  const lower = url.toLowerCase();
  if (lower.includes("github.com")) return "GitHub";
  if (lower.includes("docs.google.com/spreadsheets")) return "Sheets";
  if (lower.includes("docs.google.com")) return "Docs";
  if (lower.includes("drive.google.com")) return "Drive";
  return "Tautan";
}

export function SubTasksTab({
  project,
  assigneeFilter,
  onChangeAssigneeFilter,
  onOpenAddModal,
  onEditStatus,
  onQuickAddTask,
  onAssignTask,
  onDeleteTask,
}: SubTasksTabProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [mobileBoardStatus, setMobileBoardStatus] =
    useState<TaskStatus>("TODO");

  // Quick-add inline bar state (DC-04)
  const [quickTitle, setQuickTitle] = useState("");
  const [quickAssigneeId, setQuickAssigneeId] = useState<string | null>(null);
  const [quickAdding, setQuickAdding] = useState(false);

  // Per-card quick PIC assignment state
  const [openPickerTaskId, setOpenPickerTaskId] = useState<string | null>(null);
  const [assigningTaskId, setAssigningTaskId] = useState<string | null>(null);

  const unassignedCount = useMemo(
    () => project.subTasks.filter((t) => t.assigneeId === null).length,
    [project.subTasks]
  );

  const memberTaskCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of project.members) counts[m.userId] = 0;
    for (const t of project.subTasks) {
      if (t.assigneeId && counts[t.assigneeId] !== undefined) {
        counts[t.assigneeId] += 1;
      }
    }
    return counts;
  }, [project.members, project.subTasks]);

  const filteredTasks = useMemo(() => {
    if (assigneeFilter === "ALL") return project.subTasks;
    if (assigneeFilter === "UNASSIGNED") {
      return project.subTasks.filter((t) => t.assigneeId === null);
    }
    return project.subTasks.filter((t) => t.assigneeId === assigneeFilter);
  }, [project.subTasks, assigneeFilter]);

  const handleQuickAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed || quickAdding) return;
    setQuickAdding(true);
    try {
      const ok = await onQuickAddTask({
        title: trimmed,
        assigneeId: quickAssigneeId,
        dueDate: getDefaultH3Iso(),
      });
      if (ok) {
        setQuickTitle("");
      }
    } finally {
      setQuickAdding(false);
    }
  };

  const handleAssignPic = async (taskId: string, newUserId: string | null) => {
    setAssigningTaskId(taskId);
    try {
      await onAssignTask(taskId, newUserId);
      setOpenPickerTaskId(null);
    } finally {
      setAssigningTaskId(null);
    }
  };

  const renderTaskCard = (task: SubTaskDTO, compactBoard = false) => {
    const isUnassigned = task.assigneeId === null;
    const isPickerOpen = openPickerTaskId === task.id;
    const isAssigning = assigningTaskId === task.id;

    return (
      <article
        key={task.id}
        className={`rounded-xl p-4 transition-colors duration-120 ${
          isUnassigned
            ? "border-2 border-dashed border-[var(--status-danger)] bg-[var(--status-danger-container)]/35"
            : "border border-[var(--outline-variant)] bg-[var(--surface)] hover:bg-[var(--surface-high)]/45"
        }`}
      >
        <div
          className={`flex flex-col gap-3 ${
            compactBoard
              ? ""
              : "sm:flex-row sm:items-start sm:justify-between"
          }`}
        >
          <div className="min-w-0 flex-1 space-y-2">
            {/* Title & external doc link */}
            <div className="flex flex-wrap items-start gap-2">
              <h3 className="text-sm font-bold text-[var(--on-surface)] sm:text-base">
                {task.title}
              </h3>
              {task.docUrl && (
                <a
                  href={task.docUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-[var(--status-progress-border)] bg-[var(--status-progress-container)] px-2.5 py-1 text-xs font-semibold text-[var(--on-status-progress-container)] transition-opacity duration-120 hover:opacity-85"
                >
                  <ExternalLink
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{getDocLabel(task.docUrl)}</span>
                </a>
              )}
            </div>

            {/* Metadata row: PIC + Deadline */}
            <div className="flex flex-wrap items-center gap-2">
              {isUnassigned ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-2.5 py-1 text-xs font-bold text-[var(--on-status-danger-container)]">
                  <HelpCircle
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>? Belum Ada PIC</span>
                </span>
              ) : (
                task.assignee && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--outline-variant)] bg-[var(--surface-low)] px-2.5 py-1 text-xs font-medium text-[var(--on-surface)]">
                    <span
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                      style={{ backgroundColor: task.assignee.avatarColor }}
                      aria-hidden="true"
                    >
                      {task.assignee.initials}
                    </span>
                    <span>{task.assignee.name}</span>
                  </span>
                )
              )}

              <DeadlineBadge
                dueDate={task.dueDate}
                isDone={task.status === "DONE"}
              />
            </div>

            {/* Blocker / Progress Note */}
            {task.blockerNote && (
              <div
                className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                  task.hasBlocker || task.status === "REVIEW_OR_BLOCKED"
                    ? "border-[var(--status-warning-border)] bg-[var(--status-warning-container)] text-[var(--on-status-warning-container)]"
                    : "border-[var(--outline-variant)] bg-[var(--surface-low)] text-[var(--on-surface-variant)]"
                }`}
              >
                <AlertTriangle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{task.blockerNote}</span>
              </div>
            )}

            {/* Quick Tetapkan PIC action for unassigned tasks (R-02) */}
            {isUnassigned && (
              <div className="pt-1">
                {!isPickerOpen ? (
                  <button
                    type="button"
                    onClick={() => setOpenPickerTaskId(task.id)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--status-danger)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--on-status-danger-container)] transition-colors duration-120 hover:bg-[var(--status-danger-container)]"
                  >
                    <UserPlus
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Tetapkan PIC</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-low)] p-2.5">
                    <span className="text-xs font-semibold text-[var(--on-surface-variant)]">
                      Pilih PIC:
                    </span>
                    {project.members.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        disabled={isAssigning}
                        onClick={() => void handleAssignPic(task.id, m.userId)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--outline-variant)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--on-surface)] transition-colors duration-120 hover:border-[var(--primary)] hover:bg-[var(--secondary-container)] hover:text-[var(--on-secondary-container)] disabled:opacity-60"
                      >
                        <span
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                          style={{ backgroundColor: m.user.avatarColor }}
                          aria-hidden="true"
                        >
                          {m.user.initials}
                        </span>
                        <span>{m.user.name.split(" ")[0]}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setOpenPickerTaskId(null)}
                      className="inline-flex min-h-[44px] items-center rounded-lg px-2.5 text-xs font-semibold text-[var(--on-surface-variant)] hover:bg-[var(--surface-high)]"
                    >
                      Batal
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Actions: clickable StatusBadge ("Ubah") + Delete (M3 thumb-friendly) */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <StatusBadge
              status={task.status}
              hasBlocker={task.hasBlocker}
              onClick={() => onEditStatus(task)}
              title={`Ubah status "${task.title}"`}
              className="flex-1 justify-center sm:flex-none"
            />
            <button
              type="button"
              onClick={() => onEditStatus(task)}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-low)] px-3 py-2 text-xs font-semibold text-[var(--primary)] transition-colors duration-120 hover:bg-[var(--secondary-container)] hover:text-[var(--on-secondary-container)]"
            >
              Ubah
            </button>
            <button
              type="button"
              onClick={() => onDeleteTask(task)}
              aria-label={`Hapus sub-tugas ${task.title}`}
              title="Hapus sub-tugas"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-low)] text-[var(--on-surface-variant)] transition-colors duration-120 hover:border-[var(--status-danger-border)] hover:bg-[var(--status-danger-container)] hover:text-[var(--on-status-danger-container)]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </article>
    );
  };

  const renderGroupSection = (
    title: string,
    tasks: SubTaskDTO[],
    accentClass = "text-[var(--on-surface)]"
  ) => {
    if (tasks.length === 0) return null;
    return (
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3
            className={`font-display text-sm font-bold uppercase tracking-wide ${accentClass}`}
          >
            {title}
          </h3>
          <span className="tabular-nums rounded-full border border-[var(--outline-variant)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-bold text-[var(--on-surface-variant)]">
            {tasks.length}
          </span>
        </div>
        <div className="space-y-3">{tasks.map((t) => renderTaskCard(t))}</div>
      </section>
    );
  };

  // Grouping for Alt A: Daftar
  const listUrgentOrUnassigned = filteredTasks.filter((t) => {
    if (t.status === "DONE") return false;
    const meta = getDeadlineMeta(t.dueDate, false);
    return (
      t.assigneeId === null ||
      t.hasBlocker ||
      t.status === "REVIEW_OR_BLOCKED" ||
      meta.urgency === "overdue" ||
      meta.urgency === "today" ||
      meta.urgency === "h1"
    );
  });
  const listUrgentIds = new Set(listUrgentOrUnassigned.map((t) => t.id));
  const listInProgressOrTodo = filteredTasks.filter(
    (t) => t.status !== "DONE" && !listUrgentIds.has(t.id)
  );
  const listDone = filteredTasks.filter((t) => t.status === "DONE");

  // Grouping for Alt C: Tenggat Waktu
  const dlOverdueOrToday = filteredTasks.filter((t) => {
    if (t.status === "DONE") return false;
    const u = getDeadlineMeta(t.dueDate, false).urgency;
    return u === "overdue" || u === "today";
  });
  const dlTomorrow = filteredTasks.filter((t) => {
    if (t.status === "DONE") return false;
    return getDeadlineMeta(t.dueDate, false).urgency === "h1";
  });
  const dlUpcoming = filteredTasks.filter((t) => {
    if (t.status === "DONE") return false;
    const u = getDeadlineMeta(t.dueDate, false).urgency;
    return u === "soon" || u === "normal";
  });
  const dlDone = filteredTasks.filter((t) => t.status === "DONE");

  return (
    <div className="space-y-5">
      {/* Top Controls: Member Filter Chips (R-04) + View Switcher + CTA */}
      <div className="space-y-4 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Chip Filter Anggota (R-04) */}
          <div
            role="region"
            aria-label="Filter anggota penanggung jawab"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              onClick={() => onChangeAssigneeFilter("ALL")}
              aria-pressed={assigneeFilter === "ALL"}
              className={`tabular-nums inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors duration-120 ${
                assigneeFilter === "ALL"
                  ? "border-[var(--primary)] bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                  : "border-[var(--outline-variant)] bg-[var(--surface-low)] text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
              }`}
            >
              <span>Semua ({project.subTasks.length})</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeAssigneeFilter("UNASSIGNED")}
              aria-pressed={assigneeFilter === "UNASSIGNED"}
              className={`tabular-nums inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors duration-120 ${
                assigneeFilter === "UNASSIGNED"
                  ? "border-[var(--status-danger)] bg-[var(--status-danger-container)] text-[var(--on-status-danger-container)]"
                  : "border-[var(--status-danger-border)] bg-[var(--surface-low)] text-[var(--on-status-danger-container)] hover:bg-[var(--status-danger-container)]/60"
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Belum PIC ({unassignedCount})</span>
            </button>

            {project.members.map((m) => {
              const active = assigneeFilter === m.userId;
              const firstName = m.user.name.split(" ")[0];
              const count = memberTaskCounts[m.userId] ?? 0;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeAssigneeFilter(m.userId)}
                  aria-pressed={active}
                  title={`${m.user.name} (${count} sub-tugas)`}
                  className={`tabular-nums inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors duration-120 ${
                    active
                      ? "border-[var(--primary)] bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                      : "border-[var(--outline-variant)] bg-[var(--surface-low)] text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
                  }`}
                >
                  <span
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                    style={{ backgroundColor: m.user.avatarColor }}
                    aria-hidden="true"
                  >
                    {m.user.initials}
                  </span>
                  <span>
                    {firstName} ({count})
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenAddModal}
            className="hidden min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--primary-container)] px-4 py-2.5 text-sm font-semibold text-[var(--on-primary-container)] transition-opacity duration-120 hover:opacity-95 md:inline-flex"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Buat Sub-Tugas</span>
          </button>
        </div>

        {/* View Switcher (3 Modes) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--outline-variant)] pt-3">
          <div
            role="tablist"
            aria-label="Mode tampilan sub-tugas"
            className="flex flex-wrap items-center gap-2"
          >
            {(
              [
                { id: "list", label: "Alt A: Daftar", Icon: ListChecks },
                { id: "board", label: "Alt B: Papan Status", Icon: LayoutGrid },
                {
                  id: "deadline",
                  label: "Alt C: Tenggat Waktu",
                  Icon: CalendarClock,
                },
              ] as const
            ).map(({ id, label, Icon }) => {
              const selected = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setViewMode(id)}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors duration-120 ${
                    selected
                      ? "border-[var(--primary-container)] bg-[var(--primary-container)] text-[var(--on-primary-container)]"
                      : "border-[var(--outline-variant)] bg-[var(--surface-low)] text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <span className="tabular-nums text-xs font-medium text-[var(--on-surface-variant)]">
            Menampilkan {filteredTasks.length} sub-tugas
          </span>
        </div>
      </div>

      {/* Quick-Add Inline Bar (DC-04) */}
      <form
        onSubmit={(e) => void handleQuickAddSubmit(e)}
        className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-3.5"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex-1">
            <label htmlFor="quick-add-inline-input" className="sr-only">
              Tambah cepat sub-tugas (tenggat otomatis H-3)
            </label>
            <input
              id="quick-add-inline-input"
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="+ Tambah cepat 1 baris (otomatis tenggat 3 hari lagi)..."
              className="min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-high)] px-3.5 py-2 text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-variant)]/75 focus:border-[var(--primary)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setQuickAssigneeId(null)}
              aria-pressed={quickAssigneeId === null}
              title="Tanpa PIC"
              className={`inline-flex min-h-[44px] items-center gap-1 rounded-full border px-3 text-xs font-semibold transition-colors duration-120 ${
                quickAssigneeId === null
                  ? "border-[var(--status-danger)] bg-[var(--status-danger-container)] text-[var(--on-status-danger-container)]"
                  : "border-[var(--outline-variant)] bg-[var(--surface-low)] text-[var(--on-surface-variant)] hover:bg-[var(--surface-high)]"
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Belum PIC</span>
            </button>

            {project.members.map((m) => {
              const selected = quickAssigneeId === m.userId;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setQuickAssigneeId(m.userId)}
                  aria-pressed={selected}
                  title={`Tugaskan ke ${m.user.name}`}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors duration-120 ${
                    selected
                      ? "border-[var(--primary)] bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                      : "border-[var(--outline-variant)] bg-[var(--surface-low)] text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
                  }`}
                >
                  <span
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white"
                    style={{ backgroundColor: m.user.avatarColor }}
                    aria-hidden="true"
                  >
                    {m.user.initials}
                  </span>
                  <span className="hidden sm:inline">
                    {m.user.name.split(" ")[0]}
                  </span>
                </button>
              );
            })}

            <button
              type="submit"
              disabled={!quickTitle.trim() || quickAdding}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[var(--primary-container)] px-4 py-2 text-sm font-semibold text-[var(--on-primary-container)] transition-opacity duration-120 hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{quickAdding ? "Menambah..." : "Tambah"}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Main Content Area by View Mode */}
      {filteredTasks.length === 0 ? (
        <div className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-8 text-center">
          <p className="font-display text-base font-bold text-[var(--on-surface)]">
            Tidak ada sub-tugas pada filter ini
          </p>
          <p className="mt-1 text-sm text-[var(--on-surface-variant)]">
            Pilih filter anggota lain atau buat sub-tugas baru untuk kelompok.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {assigneeFilter !== "ALL" && (
              <button
                type="button"
                onClick={() => onChangeAssigneeFilter("ALL")}
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-low)] px-4 py-2 text-sm font-semibold text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
              >
                Tampilkan Semua
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--primary-container)] px-4 py-2 text-sm font-semibold text-[var(--on-primary-container)] hover:opacity-95"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Buat Sub-Tugas</span>
            </button>
          </div>
        </div>
      ) : viewMode === "list" ? (
        <div className="space-y-6">
          {renderGroupSection(
            "Mendesak & Belum Ada PIC",
            listUrgentOrUnassigned,
            "text-[var(--on-status-danger-container)]"
          )}
          {renderGroupSection(
            "Tahap Penulisan & Verifikasi",
            listInProgressOrTodo,
            "text-[var(--on-status-progress-container)]"
          )}
          {renderGroupSection(
            "Sudah Selesai Final",
            listDone,
            "text-[var(--on-status-success-container)]"
          )}
        </div>
      ) : viewMode === "deadline" ? (
        <div className="space-y-6">
          {renderGroupSection(
            "Terlewat & Hari Ini",
            dlOverdueOrToday,
            "text-[var(--on-status-danger-container)]"
          )}
          {renderGroupSection(
            "Besok (H-1)",
            dlTomorrow,
            "text-[var(--on-status-warning-container)]"
          )}
          {renderGroupSection(
            "Mendatang",
            dlUpcoming,
            "text-[var(--on-status-progress-container)]"
          )}
          {renderGroupSection(
            "Sudah Selesai",
            dlDone,
            "text-[var(--on-status-success-container)]"
          )}
        </div>
      ) : (
        /* Alt B: Papan Status — 4 status tabs on mobile / 4 columns on desktop */
        <div className="space-y-4">
          {/* Mobile status switcher */}
          <div className="flex flex-wrap gap-2 lg:hidden">
            {BOARD_STATUSES.map((st) => {
              const cfg = STATUS_CONFIG[st];
              const count = filteredTasks.filter((t) => t.status === st).length;
              const active = mobileBoardStatus === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setMobileBoardStatus(st)}
                  className={`tabular-nums inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors duration-120 ${
                    active
                      ? BOARD_HEADER_CLASSES[st]
                      : "border-[var(--outline-variant)] bg-[var(--surface)] text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
                  }`}
                >
                  <span>{cfg.shortLabel}</span>
                  <span>({count})</span>
                </button>
              );
            })}
          </div>

          {/* Mobile active status column */}
          <div className="space-y-3 lg:hidden">
            {filteredTasks.filter((t) => t.status === mobileBoardStatus)
              .length === 0 ? (
              <div className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-low)] p-6 text-center text-sm text-[var(--on-surface-variant)]">
                Belum ada sub-tugas dengan status{" "}
                {STATUS_CONFIG[mobileBoardStatus].label}.
              </div>
            ) : (
              filteredTasks
                .filter((t) => t.status === mobileBoardStatus)
                .map((task) => renderTaskCard(task, true))
            )}
          </div>

          {/* Desktop 4-column board */}
          <div className="hidden gap-4 lg:grid lg:grid-cols-4">
            {BOARD_STATUSES.map((st) => {
              const cfg = STATUS_CONFIG[st];
              const colTasks = filteredTasks.filter((t) => t.status === st);
              return (
                <div
                  key={st}
                  className="flex flex-col rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-low)] p-3"
                >
                  <div
                    className={`mb-3 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${BOARD_HEADER_CLASSES[st]}`}
                  >
                    <span className="text-xs font-bold">{cfg.label}</span>
                    <span className="tabular-nums rounded-full bg-[var(--surface)] px-2 py-0.5 text-xs font-bold text-[var(--on-surface)]">
                      {colTasks.length}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {colTasks.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-[var(--outline-variant)] bg-[var(--surface)]/60 px-3 py-6 text-center text-xs text-[var(--on-surface-variant)]">
                        Kosong
                      </p>
                    ) : (
                      colTasks.map((task) => renderTaskCard(task, true))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
