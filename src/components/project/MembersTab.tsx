"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  Filter,
  HelpCircle,
  Plus,
  Settings,
  UserCheck,
  Users,
} from "lucide-react";
import { DeadlineBadge } from "@/components/shared/DeadlineBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { ProjectDetailDTO, ProjectMemberDTO } from "@/types/domain";

export interface MembersTabProps {
  project: ProjectDetailDTO;
  onFilterMemberTasks: (userId: string) => void;
  onOpenAssignNewTask: (userId: string) => void;
  onOpenSettingsMembers: () => void;
  onAssignUnassignedTask: (taskId: string, assigneeId: string) => Promise<void>;
}

export function MembersTab({
  project,
  onFilterMemberTasks,
  onOpenAssignNewTask,
  onOpenSettingsMembers,
  onAssignUnassignedTask,
}: MembersTabProps) {
  const [selectedPicByTask, setSelectedPicByTask] = useState<
    Record<string, string>
  >({});
  const [assigningTaskId, setAssigningTaskId] = useState<string | null>(null);

  const leaders = project.members.filter((m) => m.role === "LEADER");
  const regularMembers = project.members.filter((m) => m.role === "MEMBER");
  const unassignedTasks = project.subTasks.filter(
    (t) => t.assigneeId === null
  );

  const handleAssign = async (taskId: string, userId: string) => {
    if (!userId) return;
    setAssigningTaskId(taskId);
    try {
      await onAssignUnassignedTask(taskId, userId);
    } finally {
      setAssigningTaskId(null);
    }
  };

  const renderBreakdownPills = (member: ProjectMemberDTO) => {
    const b = member.statusBreakdown;
    return (
      <div className="tabular-nums flex flex-wrap gap-1.5 text-xs">
        <span className="rounded-full border border-[var(--status-success-border)] bg-[var(--status-success-container)] px-2.5 py-0.5 font-semibold text-[var(--on-status-success-container)]">
          Selesai: {b.DONE}
        </span>
        <span className="rounded-full border border-[var(--status-progress-border)] bg-[var(--status-progress-container)] px-2.5 py-0.5 font-semibold text-[var(--on-status-progress-container)]">
          Dikerjakan: {b.IN_PROGRESS}
        </span>
        <span className="rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-container)] px-2.5 py-0.5 font-semibold text-[var(--on-status-warning-container)]">
          Cek/Kendala: {b.REVIEW_OR_BLOCKED}
        </span>
        <span className="rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-2.5 py-0.5 font-semibold text-[var(--on-status-danger-container)]">
          Belum Mulai: {b.TODO}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Koordinator / Ketua Section */}
      <section
        aria-labelledby="coordinator-section-heading"
        className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-5"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Crown
              className="h-5 w-5 text-[var(--primary)]"
              aria-hidden="true"
            />
            <div>
              <h2
                id="coordinator-section-heading"
                className="font-display tabular-nums text-base font-bold text-[var(--on-surface)]"
              >
                Koordinator / Ketua Proyek ({leaders.length})
              </h2>
              <p className="text-xs text-[var(--on-surface-variant)]">
                Bertanggung jawab mengoordinasikan tugas dan setelan kelompok.
              </p>
            </div>
          </div>

          {project.myRole === "LEADER" && (
            <button
              type="button"
              onClick={onOpenSettingsMembers}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-low)] px-4 py-2 text-sm font-semibold text-[var(--on-surface)] transition-colors duration-120 hover:bg-[var(--surface-high)]"
            >
              <Settings
                className="h-4 w-4 text-[var(--primary)]"
                aria-hidden="true"
              />
              <span>Kelola Anggota (Ketua)</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {leaders.map((leader) => (
            <div
              key={leader.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--status-progress-border)] bg-[var(--secondary-container)]/35 p-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ backgroundColor: leader.user.avatarColor }}
                      aria-hidden="true"
                    >
                      {leader.user.initials}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-bold text-[var(--on-surface)] sm:text-base">
                          {leader.user.name}
                        </h3>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary-container)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--on-primary-container)]">
                          <Crown className="h-3 w-3" aria-hidden="true" />
                          <span>Ketua</span>
                        </span>
                      </div>
                      <p className="font-mono-tabular truncate text-xs text-[var(--on-surface-variant)]">
                        {leader.user.nim ? `NIM ${leader.user.nim} • ` : ""}
                        {leader.user.email}
                      </p>
                    </div>
                  </div>
                  <span className="tabular-nums shrink-0 rounded-full border border-[var(--status-progress-border)] bg-[var(--surface)] px-3 py-1 text-xs font-bold text-[var(--on-status-progress-container)]">
                    {leader.taskCount} Sub-Tugas
                  </span>
                </div>

                {renderBreakdownPills(leader)}
              </div>

              <div className="flex flex-wrap gap-2 border-t border-[var(--outline-variant)] pt-3">
                <button
                  type="button"
                  onClick={() => onFilterMemberTasks(leader.userId)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--on-surface)] transition-colors duration-120 hover:bg-[var(--surface-high)]"
                >
                  <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Filter Tugas</span>
                </button>
                {leader.taskCount === 0 && (
                  <button
                    type="button"
                    onClick={() => onOpenAssignNewTask(leader.userId)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--primary-container)] px-3.5 py-2 text-xs font-semibold text-[var(--on-primary-container)] transition-opacity duration-120 hover:opacity-95"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tugaskan</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Anggota Kelompok Section */}
      <section
        aria-labelledby="members-section-heading"
        className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-5"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users
              className="h-5 w-5 text-[var(--primary)]"
              aria-hidden="true"
            />
            <div>
              <h2
                id="members-section-heading"
                className="font-display tabular-nums text-base font-bold text-[var(--on-surface)]"
              >
                Anggota Kelompok &amp; Beban Tugas ({regularMembers.length})
              </h2>
              <p className="text-xs text-[var(--on-surface-variant)]">
                Pantau pemerataan sub-tugas agar tidak ada anggota yang terlewat.
              </p>
            </div>
          </div>
        </div>

        {regularMembers.length === 0 ? (
          <p className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-low)] p-4 text-sm text-[var(--on-surface-variant)]">
            Belum ada anggota lain selain Koordinator.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {regularMembers.map((member) => {
              const hasZeroTasks = member.taskCount === 0;
              return (
                <div
                  key={member.id}
                  className={`flex flex-col justify-between gap-4 rounded-xl p-4 ${
                    hasZeroTasks
                      ? "border-2 border-[var(--status-warning)] bg-[var(--status-warning-container)]/50"
                      : "border border-[var(--outline-variant)] bg-[var(--surface-low)]"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                          style={{ backgroundColor: member.user.avatarColor }}
                          aria-hidden="true"
                        >
                          {member.user.initials}
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-[var(--on-surface)]">
                            {member.user.name}
                          </h3>
                          <p className="font-mono-tabular truncate text-xs text-[var(--on-surface-variant)]">
                            {member.user.nim
                              ? `NIM ${member.user.nim}`
                              : member.user.email}
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 rounded-full border border-[var(--outline-variant)] bg-[var(--surface)] px-2.5 py-0.5 text-xs font-bold text-[var(--on-surface)]">
                        Anggota
                      </span>
                    </div>

                    {hasZeroTasks ? (
                      <div className="flex items-start gap-2 rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-container)] px-3 py-2.5 text-xs font-bold text-[var(--on-status-warning-container)]">
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>0 Sub-Tugas — Belum kebagian tugas</span>
                      </div>
                    ) : (
                      <>
                        <div className="tabular-nums text-xs font-bold text-[var(--on-surface)]">
                          Total Beban: {member.taskCount} Sub-Tugas
                        </div>
                        {renderBreakdownPills(member)}
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-[var(--outline-variant)] pt-3">
                    {hasZeroTasks && (
                      <button
                        type="button"
                        onClick={() => onOpenAssignNewTask(member.userId)}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--primary-container)] px-3.5 py-2 text-xs font-semibold text-[var(--on-primary-container)] transition-opacity duration-120 hover:opacity-95"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Tugaskan</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onFilterMemberTasks(member.userId)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--on-surface)] transition-colors duration-120 hover:bg-[var(--surface-high)]"
                    >
                      <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Filter Tugas</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Unassigned Tasks Panel (R-02) */}
      <section
        aria-labelledby="unassigned-panel-heading"
        className={`rounded-xl p-5 ${
          unassignedTasks.length > 0
            ? "border-2 border-dashed border-[var(--status-danger-border)] bg-[var(--status-danger-container)]/40"
            : "border border-[var(--outline-variant)] bg-[var(--surface)]"
        }`}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle
              className={`h-5 w-5 ${
                unassignedTasks.length > 0
                  ? "text-[var(--status-danger)]"
                  : "text-[var(--status-success)]"
              }`}
              aria-hidden="true"
            />
            <div>
              <h2
                id="unassigned-panel-heading"
                className="font-display tabular-nums text-base font-bold text-[var(--on-surface)]"
              >
                Sub-Tugas Belum Ada PIC ({unassignedTasks.length})
              </h2>
              <p className="text-xs text-[var(--on-surface-variant)]">
                Tetapkan penanggung jawab langsung agar tidak ada tugas terlewat.
              </p>
            </div>
          </div>
        </div>

        {unassignedTasks.length === 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--status-success-border)] bg-[var(--status-success-container)] px-4 py-3 text-sm font-semibold text-[var(--on-status-success-container)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Semua sub-tugas sudah memiliki Penanggung Jawab (PIC).</span>
          </div>
        ) : (
          <div className="space-y-3">
            {unassignedTasks.map((task) => {
              const selectedPic =
                selectedPicByTask[task.id] ?? project.members[0]?.userId ?? "";
              const isSaving = assigningTaskId === task.id;
              return (
                <div
                  key={task.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--status-danger-border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-2.5 py-0.5 text-xs font-bold text-[var(--on-status-danger-container)]">
                        <HelpCircle
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        <span>? Belum Ada PIC</span>
                      </span>
                      <h3 className="text-sm font-bold text-[var(--on-surface)]">
                        {task.title}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <DeadlineBadge
                        dueDate={task.dueDate}
                        isDone={task.status === "DONE"}
                      />
                      <StatusBadge
                        status={task.status}
                        hasBlocker={task.hasBlocker}
                        compact
                      />
                    </div>
                  </div>

                  {project.members.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Pilih anggota untuk ${task.title}`}
                        value={selectedPic}
                        onChange={(e) =>
                          setSelectedPicByTask((prev) => ({
                            ...prev,
                            [task.id]: e.target.value,
                          }))
                        }
                        className="min-h-[44px] rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-high)] px-3 text-xs font-semibold text-[var(--on-surface)]"
                      >
                        {project.members.map((m) => (
                          <option key={m.id} value={m.userId}>
                            {m.user.name}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={isSaving || !selectedPic}
                        onClick={() => void handleAssign(task.id, selectedPic)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--primary-container)] px-4 py-2 text-xs font-semibold text-[var(--on-primary-container)] transition-opacity duration-120 hover:opacity-95 disabled:opacity-60"
                      >
                        <UserCheck className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {isSaving ? "Menyimpan..." : "Tetapkan PIC"}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
