"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckSquare,
  Lock,
  MessageSquareText,
  Plus,
  Settings,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AddSubTaskModal } from "@/components/project/AddSubTaskModal";
import { MembersTab } from "@/components/project/MembersTab";
import { OverviewTab } from "@/components/project/OverviewTab";
import { SettingsTab } from "@/components/project/SettingsTab";
import { StatusUpdateModal } from "@/components/project/StatusUpdateModal";
import { SubTasksTab } from "@/components/project/SubTasksTab";
import { useAuth, useToast } from "@/components/shared/AppProviders";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { WhatsAppSummaryModal } from "@/components/shared/WhatsAppSummaryModal";
import type { ProjectDetailDTO, SubTaskDTO } from "@/types/domain";

type ProjectTab = "overview" | "subtasks" | "members" | "settings";

function parseTabParam(raw: string | null): ProjectTab {
  if (
    raw === "overview" ||
    raw === "subtasks" ||
    raw === "members" ||
    raw === "settings"
  ) {
    return raw;
  }
  return "overview";
}

function ProjectWorkspaceContent() {
  const params = useParams<{ id: string }>();
  const projectId = typeof params?.id === "string" ? params.id : "";
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [project, setProject] = useState<ProjectDetailDTO | null>(null);
  const [fetchedKey, setFetchedKey] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeTab = parseTabParam(searchParams.get("tab"));
  const assigneeFilter = searchParams.get("assignee") || "ALL";

  const expectedKey = user && projectId ? `${projectId}:${user.id}` : null;
  const loading =
    authLoading || (Boolean(expectedKey) && fetchedKey !== expectedKey);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [defaultAssigneeId, setDefaultAssigneeId] = useState<
    string | null | undefined
  >(undefined);
  const [statusModalTask, setStatusModalTask] = useState<SubTaskDTO | null>(
    null
  );
  const [showWAModal, setShowWAModal] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<SubTaskDTO | null>(null);
  const [deletingTask, setDeletingTask] = useState(false);

  const updateUrlParams = useCallback(
    (tab: ProjectTab, assignee?: string) => {
      if (!projectId) return;
      const nextParams = new URLSearchParams();
      nextParams.set("tab", tab);
      if (tab === "subtasks" && assignee && assignee !== "ALL") {
        nextParams.set("assignee", assignee);
      }
      router.replace(`/projects/${projectId}?${nextParams.toString()}`, {
        scroll: false,
      });
    },
    [projectId, router]
  );

  const handleTabChange = (tab: ProjectTab, nextAssignee?: string) => {
    const resolvedAssignee = nextAssignee ?? assigneeFilter;
    updateUrlParams(tab, resolvedAssignee);
  };

  const handleAssigneeFilterChange = (nextFilter: string) => {
    updateUrlParams("subtasks", nextFilter);
  };

  const fetchProject = useCallback(async () => {
    if (!projectId) return;
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        cache: "no-store",
      });
      if (res.status === 401) {
        setErrorMsg("Sesi masuk berakhir. Silakan masuk kembali.");
        setProject(null);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.project) {
        setErrorMsg(
          data?.error ?? "Proyek tidak ditemukan atau Anda bukan anggota."
        );
        setProject(null);
        return;
      }
      setProject(data.project);
      setErrorMsg(null);
    } catch {
      setErrorMsg("Gagal memuat data proyek. Periksa koneksi Anda.");
    } finally {
      if (user?.id) {
        setFetchedKey(`${projectId}:${user.id}`);
      }
    }
  }, [projectId, user?.id]);

  useEffect(() => {
    if (authLoading || !user || !projectId) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/projects/${projectId}`, {
          cache: "no-store",
        });
        if (cancelled) return;
        if (res.status === 401) {
          setErrorMsg("Sesi masuk berakhir. Silakan masuk kembali.");
          setProject(null);
          setFetchedKey(`${projectId}:${user.id}`);
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok || !data?.project) {
          setErrorMsg(
            data?.error ?? "Proyek tidak ditemukan atau Anda bukan anggota."
          );
          setProject(null);
          setFetchedKey(`${projectId}:${user.id}`);
          return;
        }
        setProject(data.project);
        setErrorMsg(null);
        setFetchedKey(`${projectId}:${user.id}`);
      } catch {
        if (cancelled) return;
        setErrorMsg("Gagal memuat data proyek. Periksa koneksi Anda.");
        setFetchedKey(`${projectId}:${user.id}`);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, projectId]);

  const handleQuickAddTask = async (payload: {
    title: string;
    assigneeId: string | null;
    dueDate: string;
  }): Promise<boolean> => {
    if (!projectId) return false;
    try {
      const res = await fetch(`/api/projects/${projectId}/subtasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast({
          message: data?.error ?? "Gagal menambahkan sub-tugas.",
          type: "error",
        });
        return false;
      }
      await fetchProject();
      showToast({
        message: `Sub-tugas "${payload.title}" ditambahkan.`,
        type: "success",
      });
      return true;
    } catch {
      showToast({
        message: "Terjadi kesalahan jaringan saat menambah sub-tugas.",
        type: "error",
      });
      return false;
    }
  };

  const handleAssignTask = async (
    taskId: string,
    assigneeId: string | null
  ) => {
    if (!projectId) return;
    try {
      const res = await fetch(`/api/projects/${projectId}/subtasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assigneeId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast({
          message: data?.error ?? "Gagal menetapkan PIC sub-tugas.",
          type: "error",
        });
        return;
      }
      await fetchProject();
      const memberName = project?.members.find(
        (m) => m.userId === assigneeId
      )?.user.name;
      showToast({
        message: assigneeId
          ? `PIC ditetapkan ke ${memberName ?? "anggota"}.`
          : "PIC dikosongkan (Belum Ada PIC).",
        type: "success",
      });
    } catch {
      showToast({
        message: "Gagal menghubungi server saat menetapkan PIC.",
        type: "error",
      });
    }
  };

  const handleConfirmDeleteTask = async () => {
    if (!projectId || !taskToDelete || deletingTask) return;
    setDeletingTask(true);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/subtasks/${taskToDelete.id}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast({
          message: data?.error ?? "Gagal menghapus sub-tugas.",
          type: "error",
        });
        return;
      }
      const deletedTitle = taskToDelete.title;
      setTaskToDelete(null);
      await fetchProject();
      showToast({
        message: `Sub-tugas "${deletedTitle}" dihapus.`,
        type: "info",
      });
    } catch {
      showToast({
        message: "Terjadi kesalahan jaringan saat menghapus sub-tugas.",
        type: "error",
      });
    } finally {
      setDeletingTask(false);
    }
  };

  const isLeader = project?.myRole === "LEADER";

  return (
    <AppShell
      breadcrumb={project?.title}
      hideMobileBottomNav
      mobileBackHref="/"
      onQuickAdd={() => {
        setDefaultAssigneeId(undefined);
        setShowAddModal(true);
      }}
      onOpenWhatsApp={() => setShowWAModal(true)}
    >
      {loading || authLoading ? (
        <div
          className="space-y-4 p-4 sm:p-6 lg:p-8"
          aria-busy="true"
          aria-label="Memuat proyek"
        >
          <div className="h-12 w-full animate-pulse rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)]" />
          <div className="h-52 w-full animate-pulse rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)]" />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="h-64 animate-pulse rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)]" />
            <div className="h-64 animate-pulse rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)]" />
          </div>
        </div>
      ) : errorMsg || !project ? (
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="mx-auto my-6 max-w-lg rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-6 text-center">
            <AlertTriangle
              className="mx-auto mb-3 h-10 w-10 text-[var(--status-danger)]"
              aria-hidden="true"
            />
            <h1 className="font-display text-lg font-bold text-[var(--on-surface)]">
              Tidak Dapat Membuka Proyek
            </h1>
            <p className="mt-1 text-sm text-[var(--on-surface-variant)]">
              {errorMsg ?? "Proyek tidak ditemukan."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-low)] px-4 py-2 text-sm font-semibold text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Kembali ke Beranda</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setFetchedKey(null);
                  void fetchProject();
                }}
                className="inline-flex min-h-[44px] items-center rounded-full bg-[var(--primary-container)] px-4 py-2 text-sm font-semibold text-[var(--on-primary-container)] hover:opacity-95"
              >
                Coba Lagi
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div>
          {/* Google Classroom 4-Tab Bar */}
          <nav
            aria-label="Navigasi tab proyek"
            className="sticky top-14 z-20 border-b border-[var(--outline-variant)] bg-[var(--surface-low)] md:top-16"
          >
            {/* Mobile (< md): equal-width 4-tab bar with zero horizontal scroll clipping */}
            <div role="tablist" className="grid grid-cols-4 md:hidden">
              {(
                [
                  { id: "overview", label: "Ringkasan" },
                  { id: "subtasks", label: "Sub-Tugas" },
                  { id: "members", label: "Anggota" },
                  { id: "settings", label: "Setelan" },
                ] as const
              ).map(({ id, label }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(id)}
                    className={`inline-flex min-h-[44px] items-center justify-center border-b-2 px-1 py-2 text-center text-xs transition-colors duration-120 ${
                      active
                        ? "border-[var(--primary)] font-bold text-[var(--primary)]"
                        : "border-transparent font-medium text-[var(--on-surface-variant)] hover:bg-[var(--surface-high)] hover:text-[var(--on-surface)]"
                    }`}
                  >
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Desktop (md:): Google Classroom horizontal tabs with count pills */}
            <div
              role="tablist"
              className="hidden items-center gap-2 overflow-x-auto px-6 md:flex lg:px-8"
            >
              {(
                [
                  {
                    id: "overview",
                    label: "Ringkasan Proyek",
                    count: null,
                    Icon: BookOpen,
                  },
                  {
                    id: "subtasks",
                    label: "Sub-Tugas Kelompok",
                    count: project.subTasks.length,
                    Icon: CheckSquare,
                  },
                  {
                    id: "members",
                    label: "Anggota & Beban",
                    count: project.members.length,
                    Icon: Users,
                  },
                  {
                    id: "settings",
                    label: "Setelan Proyek (Ketua)",
                    count: null,
                    Icon: isLeader ? Settings : Lock,
                  },
                ] as const
              ).map(({ id, label, count, Icon }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(id)}
                    className={`relative inline-flex min-h-[48px] shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-semibold transition-colors duration-120 ${
                      active
                        ? "border-[var(--primary)] text-[var(--primary)]"
                        : "border-transparent text-[var(--on-surface-variant)] hover:bg-[var(--surface-high)] hover:text-[var(--on-surface)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                    {count !== null && (
                      <span
                        className={`tabular-nums rounded-full px-2 py-0.5 text-xs font-bold ${
                          active
                            ? "bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                            : "bg-[var(--surface-high)] text-[var(--on-surface-variant)]"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                    {id === "settings" && !isLeader && (
                      <span className="rounded-full border border-[var(--outline-variant)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--on-surface-variant)]">
                        Anggota
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Active Tab Content */}
          <div role="tabpanel" className="p-4 pb-24 sm:p-6 lg:p-8 md:pb-10">
            {activeTab === "overview" && (
              <OverviewTab
                project={project}
                currentUserId={user?.id}
                onOpenSubTasks={(filter) =>
                  handleTabChange("subtasks", filter ?? "ALL")
                }
                onOpenAddModal={() => {
                  setDefaultAssigneeId(undefined);
                  setShowAddModal(true);
                }}
                onEditStatus={(task) => setStatusModalTask(task)}
                onOpenWhatsApp={() => setShowWAModal(true)}
                onAssignTask={handleAssignTask}
              />
            )}

            {activeTab === "subtasks" && (
              <SubTasksTab
                project={project}
                assigneeFilter={assigneeFilter}
                onChangeAssigneeFilter={handleAssigneeFilterChange}
                onOpenAddModal={() => {
                  setDefaultAssigneeId(
                    assigneeFilter !== "ALL" && assigneeFilter !== "UNASSIGNED"
                      ? assigneeFilter
                      : undefined
                  );
                  setShowAddModal(true);
                }}
                onEditStatus={(task) => setStatusModalTask(task)}
                onQuickAddTask={handleQuickAddTask}
                onAssignTask={handleAssignTask}
                onDeleteTask={(task) => setTaskToDelete(task)}
              />
            )}

            {activeTab === "members" && (
              <MembersTab
                project={project}
                onFilterMemberTasks={(userId) =>
                  handleTabChange("subtasks", userId)
                }
                onOpenAssignNewTask={(userId) => {
                  setDefaultAssigneeId(userId);
                  setShowAddModal(true);
                }}
                onOpenSettingsMembers={() => handleTabChange("settings")}
                onAssignUnassignedTask={handleAssignTask}
              />
            )}

            {activeTab === "settings" && (
              <SettingsTab project={project} onRefresh={fetchProject} />
            )}
          </div>

          {/* Mobile Bottom-Docked Contextual CTA (M2–M4) */}
          {activeTab !== "settings" && (
            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--outline-variant)] bg-[var(--surface-low)] px-4 py-3 md:hidden">
              {activeTab === "overview" && (
                <button
                  type="button"
                  onClick={() => setShowWAModal(true)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[var(--primary-container)] px-4 py-2.5 text-sm font-semibold text-[var(--on-primary-container)] transition-opacity duration-120 hover:opacity-95"
                >
                  <MessageSquareText
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Salin Ringkasan Progres ke WA</span>
                </button>
              )}

              {activeTab === "subtasks" && (
                <button
                  type="button"
                  onClick={() => {
                    setDefaultAssigneeId(
                      assigneeFilter !== "ALL" &&
                        assigneeFilter !== "UNASSIGNED"
                        ? assigneeFilter
                        : undefined
                    );
                    setShowAddModal(true);
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[var(--primary-container)] px-4 py-2.5 text-sm font-semibold text-[var(--on-primary-container)] transition-opacity duration-120 hover:opacity-95"
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Tambah Sub-Tugas</span>
                </button>
              )}

              {activeTab === "members" && (
                <button
                  type="button"
                  onClick={() => {
                    if (isLeader) {
                      handleTabChange("settings");
                    } else {
                      setDefaultAssigneeId(undefined);
                      setShowAddModal(true);
                    }
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[var(--primary-container)] px-4 py-2.5 text-sm font-semibold text-[var(--on-primary-container)] transition-opacity duration-120 hover:opacity-95"
                >
                  {isLeader ? (
                    <>
                      <Settings
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Kelola Proyek &amp; Anggota (Ketua)</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Tambah Sub-Tugas</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {/* Modals */}
          <AddSubTaskModal
            open={showAddModal}
            onClose={() => setShowAddModal(false)}
            projectId={project.id}
            members={project.members}
            defaultAssigneeId={defaultAssigneeId}
            onCreated={fetchProject}
          />

          <StatusUpdateModal
            open={Boolean(statusModalTask)}
            task={statusModalTask}
            projectId={project.id}
            onClose={() => setStatusModalTask(null)}
            onUpdated={fetchProject}
          />

          <WhatsAppSummaryModal
            open={showWAModal}
            onClose={() => setShowWAModal(false)}
            project={project}
          />

          <ConfirmDialog
            open={Boolean(taskToDelete)}
            variant="danger"
            loading={deletingTask}
            title="Hapus Sub-Tugas?"
            description={
              taskToDelete
                ? `Yakin ingin menghapus sub-tugas "${taskToDelete.title}"? Tindakan ini tidak dapat dibatalkan.`
                : ""
            }
            confirmLabel="Ya, Hapus"
            cancelLabel="Batal"
            onConfirm={handleConfirmDeleteTask}
            onCancel={() => {
              if (!deletingTask) setTaskToDelete(null);
            }}
          />
        </div>
      )}
    </AppShell>
  );
}

export default function ProjectWorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg)] p-6">
          <div className="mx-auto max-w-6xl space-y-4">
            <div className="h-12 w-full animate-pulse rounded-xl bg-[var(--surface)]" />
            <div className="h-56 w-full animate-pulse rounded-xl bg-[var(--surface)]" />
          </div>
        </div>
      }
    >
      <ProjectWorkspaceContent />
    </Suspense>
  );
}
