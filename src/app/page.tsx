"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderPlus,
  HelpCircle,
  Loader2,
  MessageCircle,
  Plus,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useAuth } from "@/components/shared/AppProviders";
import { DeadlineBadge } from "@/components/shared/DeadlineBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { WhatsAppSummaryModal } from "@/components/shared/WhatsAppSummaryModal";
import { ProjectCard } from "@/components/dashboard/ProjectCard";
import { CreateOrJoinProjectModal } from "@/components/dashboard/CreateOrJoinProjectModal";
import { UrgentTasksModal } from "@/components/dashboard/UrgentTasksModal";
import { STATUS_CONFIG } from "@/lib/status";
import type {
  ProjectDetailDTO,
  ProjectSummaryDTO,
  TaskStatus,
  UrgentTaskItemDTO,
} from "@/types/domain";

type DashboardView = "beranda" | "tenggat" | "tugas" | "arsip";

function parseViewParam(raw: string | null): DashboardView {
  if (raw === "tenggat" || raw === "tugas" || raw === "arsip") {
    return raw;
  }
  return "beranda";
}

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const view = parseViewParam(searchParams.get("view"));
  const actionParam = searchParams.get("action");

  const [projects, setProjects] = useState<ProjectSummaryDTO[]>([]);
  const [urgentTasks, setUrgentTasks] = useState<UrgentTaskItemDTO[]>([]);
  const [myTasks, setMyTasks] = useState<UrgentTaskItemDTO[]>([]);
  const [deadlinesState, setDeadlinesState] = useState<{
    key: string;
    tasks: UrgentTaskItemDTO[];
  }>({ key: "", tasks: [] });
  const [loadingData, setLoadingData] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUrgentModal, setShowUrgentModal] = useState(false);
  const [showWAModal, setShowWAModal] = useState(false);
  const [myTaskFilter, setMyTaskFilter] = useState<"ALL" | TaskStatus>("ALL");

  const loadDashboardData = useCallback(async () => {
    const res = await fetch("/api/projects", { cache: "no-store" });
    if (!res.ok) {
      throw new Error("Gagal memuat daftar proyek kelompok.");
    }
    const data = await res.json();
    setProjects(Array.isArray(data?.projects) ? data.projects : []);
    setUrgentTasks(Array.isArray(data?.urgentTasks) ? data.urgentTasks : []);
    setMyTasks(Array.isArray(data?.myTasks) ? data.myTasks : []);
  }, []);

  const refreshDashboard = useCallback(async () => {
    if (!user) return;
    setLoadingData(true);
    setErrorMsg(null);
    try {
      await loadDashboardData();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memuat data beranda."
      );
    } finally {
      setLoadingData(false);
    }
  }, [user, loadDashboardData]);

  useEffect(() => {
    if (authLoading || !user) return;
    let cancelled = false;
    fetch("/api/projects", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Gagal memuat daftar proyek kelompok.");
        }
        const data = await res.json();
        if (!cancelled) {
          setProjects(Array.isArray(data?.projects) ? data.projects : []);
          setUrgentTasks(
            Array.isArray(data?.urgentTasks) ? data.urgentTasks : []
          );
          setMyTasks(Array.isArray(data?.myTasks) ? data.myTasks : []);
          setErrorMsg(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : "Gagal memuat data beranda."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingData(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  const activeProjects = useMemo(
    () => projects.filter((p) => !p.archived),
    [projects]
  );

  const archivedProjects = useMemo(
    () => projects.filter((p) => p.archived),
    [projects]
  );

  const deadlinesKey = useMemo(
    () => activeProjects.map((p) => p.id).join(","),
    [activeProjects]
  );

  // Fetch full task deadlines across active projects when user opens Tenggat view
  useEffect(() => {
    if (view !== "tenggat" || activeProjects.length === 0) return;

    let cancelled = false;
    const currentKey = deadlinesKey;

    Promise.all(
      activeProjects.map(async (proj) => {
        const res = await fetch(`/api/projects/${proj.id}`, {
          cache: "no-store",
        });
        if (!res.ok) return [];
        const data = await res.json();
        const detail: ProjectDetailDTO | undefined = data?.project;
        if (!detail) return [];
        return detail.subTasks
          .filter((t) => t.status !== "DONE")
          .map<UrgentTaskItemDTO>((t) => ({
            id: t.id,
            title: t.title,
            status: t.status,
            hasBlocker: t.hasBlocker,
            blockerNote: t.blockerNote,
            dueDate: t.dueDate,
            projectId: detail.id,
            projectTitle: detail.title,
            assignee: t.assignee,
          }));
      })
    )
      .then((nested) => {
        if (cancelled) return;
        const merged = nested
          .flat()
          .sort(
            (a, b) =>
              new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
          );
        setDeadlinesState({ key: currentKey, tasks: merged });
      })
      .catch(() => {
        if (!cancelled) {
          setDeadlinesState({ key: currentKey, tasks: urgentTasks });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [view, activeProjects, deadlinesKey, urgentTasks]);

  const loadingDeadlines =
    view === "tenggat" &&
    activeProjects.length > 0 &&
    deadlinesState.key !== deadlinesKey;

  const displayedDeadlines =
    deadlinesState.key === deadlinesKey && deadlinesState.tasks.length > 0
      ? deadlinesState.tasks
      : urgentTasks;

  const filteredMyTasks = useMemo(() => {
    if (myTaskFilter === "ALL") return myTasks;
    return myTasks.filter((t) => t.status === myTaskFilter);
  }, [myTasks, myTaskFilter]);

  const isCreateModalOpen = showCreateModal || actionParam === "add";

  const handleCloseCreateModal = () => {
    setShowCreateModal(false);
    if (actionParam === "add") {
      router.replace(view === "beranda" ? "/" : `/?view=${view}`);
    }
  };

  return (
    <AppShell
      activeNav={view}
      onQuickAdd={() => setShowCreateModal(true)}
      onOpenWhatsApp={() => setShowWAModal(true)}
    >
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
        {errorMsg && (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-4 py-3 text-sm font-medium text-[var(--on-status-danger-container)]"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => void refreshDashboard()}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--status-danger-border)] bg-[var(--surface)] px-3.5 text-xs font-bold text-[var(--on-status-danger-container)]"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* VIEW: BERANDA */}
        {view === "beranda" && (
          <>
            <div className="flex flex-col gap-4 border-b border-[var(--outline-variant)] pb-5">
              <div>
                <h1 className="font-display text-xl font-bold text-[var(--on-surface)] sm:text-2xl">
                  Beranda Proyek Kelompok
                </h1>
                <p className="mt-1 text-sm text-[var(--on-surface-variant)]">
                  Pantau progres tiap kelompok, PIC yang belum ditetapkan, dan tenggat waktu terdekat.
                </p>
              </div>

              {/* Quick-Action Pill Bar */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowUrgentModal(true)}
                  className="tabular-nums inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-4 py-2 text-xs font-bold text-[var(--on-status-danger-container)] transition-opacity hover:opacity-90 sm:w-auto sm:justify-start sm:text-sm"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Harus diselesaikan segera ({urgentTasks.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowWAModal(true)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--status-success-border)] bg-[var(--status-success-container)] px-4 py-2 text-xs font-bold text-[var(--on-status-success-container)] transition-opacity hover:opacity-90 sm:text-sm"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Ringkasan Grup WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="hidden min-h-[44px] items-center gap-2 rounded-full bg-[var(--primary-container)] px-4 py-2 text-xs font-bold text-[var(--on-primary-container)] transition-colors hover:bg-[#1967D2] sm:text-sm md:inline-flex"
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Tambahkan proyek</span>
                </button>
              </div>
            </div>

            {loadingData ? (
              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-72 animate-pulse rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)]"
                  />
                ))}
              </div>
            ) : activeProjects.length === 0 ? (
              <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--outline-variant)] bg-[var(--surface)] px-6 py-12 text-center">
                <FolderPlus
                  className="h-10 w-10 text-[var(--primary)]"
                  aria-hidden="true"
                />
                <h2 className="font-display mt-3 text-base font-bold text-[var(--on-surface)]">
                  Belum ada proyek kelompok aktif
                </h2>
                <p className="mt-1 max-w-md text-sm text-[var(--on-surface-variant)]">
                  Buat proyek kelompok baru atau gabung menggunakan kode undangan seperti{" "}
                  <strong className="font-mono-tabular text-[var(--on-surface)]">
                    IMK-K3-2026
                  </strong>
                  .
                </p>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--primary-container)] px-5 text-sm font-bold text-[var(--on-primary-container)] hover:bg-[#1967D2]"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Tambahkan Proyek Kelompok</span>
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {activeProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            )}

            {/* Mobile Sticky Bottom CTA above mobile bottom nav */}
            <div className="sticky bottom-[66px] z-20 mt-6 md:hidden">
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[var(--primary-container)] px-5 py-3 text-sm font-bold text-[var(--on-primary-container)] shadow-lg transition-colors hover:bg-[#1967D2]"
              >
                <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Tambahkan Proyek Kelompok</span>
              </button>
            </div>
          </>
        )}

        {/* VIEW: TENGGAT */}
        {view === "tenggat" && (
          <div className="space-y-5">
            <div className="border-b border-[var(--outline-variant)] pb-4">
              <h1 className="font-display text-xl font-bold text-[var(--on-surface)] sm:text-2xl">
                Tenggat Waktu Lintas Proyek
              </h1>
              <p className="mt-1 text-sm text-[var(--on-surface-variant)]">
                Daftar seluruh sub-tugas yang belum selesai diurutkan berdasarkan batas waktu terdekat.
              </p>
            </div>

            {loadingData || loadingDeadlines ? (
              <div className="flex min-h-[200px] items-center justify-center gap-2 text-sm text-[var(--on-surface-variant)]">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--primary)]" />
                <span>Mengurutkan tenggat waktu proyek...</span>
              </div>
            ) : displayedDeadlines.length === 0 ? (
              <div className="rounded-xl border border-[var(--status-success-border)] bg-[var(--status-success-container)]/50 p-8 text-center">
                <CheckCircle2
                  className="mx-auto h-8 w-8 text-[var(--on-status-success-container)]"
                  aria-hidden="true"
                />
                <p className="font-display mt-2 text-sm font-bold text-[var(--on-surface)]">
                  Tidak ada tenggat waktu aktif yang tertunda.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {displayedDeadlines.map((task) => {
                  const unassigned = !task.assignee;
                  return (
                    <div
                      key={task.id}
                      className={`flex flex-col justify-between gap-3 rounded-xl p-4 transition-colors sm:flex-row sm:items-center ${
                        unassigned
                          ? "border-2 border-dashed border-[var(--status-danger)] bg-[var(--status-danger-container)]/35"
                          : "border border-[var(--outline-variant)] bg-[var(--surface)] hover:bg-[var(--surface-high)]"
                      }`}
                    >
                      <div className="min-w-0 space-y-1.5">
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
                        <h2 className="text-sm font-bold text-[var(--on-surface)] sm:text-base">
                          {task.title}
                        </h2>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <DeadlineBadge
                            dueDate={task.dueDate}
                            isDone={task.status === "DONE"}
                          />
                          {task.assignee ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--on-surface-variant)]">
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
                            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-2 py-0.5 text-xs font-bold text-[var(--on-status-danger-container)]">
                              <HelpCircle
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Belum Ada PIC</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <Link
                        href={`/projects/${task.projectId}?tab=subtasks`}
                        className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-low)] px-4 text-xs font-bold text-[var(--primary)] transition-colors hover:bg-[var(--secondary-container)] hover:text-[var(--on-secondary-container)]"
                      >
                        <span>Lihat di Proyek</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* VIEW: TUGAS SAYA */}
        {view === "tugas" && (
          <div className="space-y-5">
            <div className="border-b border-[var(--outline-variant)] pb-4">
              <h1 className="font-display tabular-nums text-xl font-bold text-[var(--on-surface)] sm:text-2xl">
                Tugas Saya ({myTasks.length})
              </h1>
              <p className="mt-1 text-sm text-[var(--on-surface-variant)]">
                Semua sub-tugas yang menjadi tanggung jawab Anda ({user?.name}) di proyek aktif.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setMyTaskFilter("ALL")}
                  className={`tabular-nums inline-flex min-h-[44px] items-center rounded-full border px-4 text-xs font-semibold transition-colors ${
                    myTaskFilter === "ALL"
                      ? "border-[var(--primary)] bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                      : "border-[var(--outline-variant)] bg-[var(--surface)] text-[var(--on-surface-variant)] hover:bg-[var(--surface-high)]"
                  }`}
                >
                  Semua ({myTasks.length})
                </button>
                {(
                  [
                    "TODO",
                    "IN_PROGRESS",
                    "REVIEW_OR_BLOCKED",
                    "DONE",
                  ] as TaskStatus[]
                ).map((st) => {
                  const count = myTasks.filter((t) => t.status === st).length;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setMyTaskFilter(st)}
                      className={`tabular-nums inline-flex min-h-[44px] items-center rounded-full border px-4 text-xs font-semibold transition-colors ${
                        myTaskFilter === st
                          ? "border-[var(--primary)] bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                          : "border-[var(--outline-variant)] bg-[var(--surface)] text-[var(--on-surface-variant)] hover:bg-[var(--surface-high)]"
                      }`}
                    >
                      {STATUS_CONFIG[st].shortLabel} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {loadingData ? (
              <div className="flex min-h-[200px] items-center justify-center gap-2 text-sm text-[var(--on-surface-variant)]">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--primary)]" />
                <span>Memuat tugas Anda...</span>
              </div>
            ) : filteredMyTasks.length === 0 ? (
              <div className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-8 text-center">
                <Clock
                  className="mx-auto h-8 w-8 text-[var(--on-surface-variant)]"
                  aria-hidden="true"
                />
                <p className="mt-2 text-sm font-bold text-[var(--on-surface)]">
                  Belum ada tugas pada filter ini.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredMyTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-4 transition-colors hover:bg-[var(--surface-high)] sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1.5">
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
                      <h2 className="text-sm font-bold text-[var(--on-surface)] sm:text-base">
                        {task.title}
                      </h2>
                      <DeadlineBadge
                        dueDate={task.dueDate}
                        isDone={task.status === "DONE"}
                      />
                      {task.blockerNote && (
                        <p className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-container)] px-3 py-1.5 text-xs font-medium text-[var(--on-status-warning-container)]">
                          Catatan: {task.blockerNote}
                        </p>
                      )}
                    </div>

                    <Link
                      href={`/projects/${task.projectId}?tab=subtasks&assignee=${user?.id ?? ""}`}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--primary-container)] px-4 text-xs font-bold text-[var(--on-primary-container)] transition-colors hover:bg-[#1967D2]"
                    >
                      <span>Kelola Tugas</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW: ARSIP */}
        {view === "arsip" && (
          <div className="space-y-5">
            <div className="border-b border-[var(--outline-variant)] pb-4">
              <h1 className="font-display tabular-nums text-xl font-bold text-[var(--on-surface)] sm:text-2xl">
                Arsip Proyek ({archivedProjects.length})
              </h1>
              <p className="mt-1 text-sm text-[var(--on-surface-variant)]">
                Proyek kelompok semester lalu atau mata kuliah yang sudah selesai.
              </p>
            </div>

            {loadingData ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                <div className="h-72 animate-pulse rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)]" />
              </div>
            ) : archivedProjects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--outline-variant)] bg-[var(--surface)] p-10 text-center">
                <Archive
                  className="mx-auto h-9 w-9 text-[var(--on-surface-variant)]"
                  aria-hidden="true"
                />
                <p className="mt-2 text-sm font-bold text-[var(--on-surface)]">
                  Belum ada proyek yang diarsipkan.
                </p>
                <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
                  Ketua kelompok dapat mengarsipkan proyek melalui tab Setelan Proyek.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {archivedProjects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Dashboard Modals */}
      <CreateOrJoinProjectModal
        open={isCreateModalOpen}
        onClose={handleCloseCreateModal}
        onSuccess={async () => {
          await refreshDashboard();
        }}
      />

      <UrgentTasksModal
        open={showUrgentModal}
        onClose={() => setShowUrgentModal(false)}
        tasks={urgentTasks}
      />

      <WhatsAppSummaryModal
        open={showWAModal}
        onClose={() => setShowWAModal(false)}
        projects={activeProjects}
      />
    </AppShell>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg)]">
          <Loader2 className="h-7 w-7 animate-spin text-[var(--primary)]" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
