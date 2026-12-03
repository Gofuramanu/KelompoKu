"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  ImagePlus,
  Info,
  Lock,
  Save,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import { useToast } from "@/components/shared/AppProviders";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { BANNER_PRESETS } from "@/lib/status";
import type {
  MemberRole,
  ProjectDetailDTO,
  ProjectMemberDTO,
  UserDTO,
} from "@/types/domain";

export interface SettingsTabProps {
  project: ProjectDetailDTO;
  onRefresh: () => Promise<void>;
}

function toLocalDateTimeInput(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function SettingsTab({ project, onRefresh }: SettingsTabProps) {
  const formKey = `${project.id}:${project.title}:${project.subtitle}:${project.mainDeadline}:${project.bannerColor}:${project.bannerImage ?? ""}:${project.archived}:${project.myRole}`;
  return (
    <SettingsTabContent key={formKey} project={project} onRefresh={onRefresh} />
  );
}

function SettingsTabContent({ project, onRefresh }: SettingsTabProps) {
  const { showToast } = useToast();
  const isLeader = project.myRole === "LEADER";

  // Mobile sub-switcher (M5 / M6)
  const [mobileSection, setMobileSection] = useState<"info" | "members">("info");

  // Section 1: Project Info & Banner
  const [title, setTitle] = useState(project.title);
  const [subtitle, setSubtitle] = useState(project.subtitle);
  const [mainDeadline, setMainDeadline] = useState(() =>
    toLocalDateTimeInput(project.mainDeadline)
  );
  const [bannerColor, setBannerColor] = useState(project.bannerColor);
  const [bannerImage, setBannerImage] = useState<string | null>(
    project.bannerImage
  );
  const [archived, setArchived] = useState(project.archived);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingProject, setSavingProject] = useState(false);

  // Section 2: Members Management
  const [identifier, setIdentifier] = useState("");
  const [addingMember, setAddingMember] = useState(false);
  const [allUsers, setAllUsers] = useState<UserDTO[]>([]);
  const [copiedCode, setCopiedCode] = useState(false);
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null);
  const [memberToKick, setMemberToKick] = useState<ProjectMemberDTO | null>(
    null
  );
  const [kicking, setKicking] = useState(false);

  useEffect(() => {
    if (!isLeader) return;
    let active = true;
    const loadUsers = async () => {
      try {
        const res = await fetch("/api/users", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active && Array.isArray(data?.users)) {
          setAllUsers(data.users);
        }
      } catch {
        // Ignore non-critical quick-pick failure
      }
    };
    void loadUsers();
    return () => {
      active = false;
    };
  }, [isLeader, project.members.length]);

  const memberUserIds = useMemo(
    () => new Set(project.members.map((m) => m.userId)),
    [project.members]
  );

  const nonMemberSuggestions = useMemo(() => {
    const q = identifier.trim().toLowerCase();
    return allUsers
      .filter((u) => !memberUserIds.has(u.id))
      .filter((u) => {
        if (!q) return true;
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.nim ?? "").toLowerCase().includes(q)
        );
      });
  }, [allUsers, memberUserIds, identifier]);

  const leaderCount = useMemo(
    () => project.members.filter((m) => m.role === "LEADER").length,
    [project.members]
  );

  const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !isLeader) return;

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) {
        showToast({
          message: data?.error ?? "Gagal mengunggah foto sampul.",
          type: "error",
        });
        return;
      }
      setBannerImage(data.url);
      showToast({
        message:
          "Foto sampul diunggah. Klik 'Simpan Perubahan Proyek' untuk menyimpan.",
        type: "info",
      });
    } catch {
      showToast({
        message: "Terjadi kesalahan saat mengunggah gambar.",
        type: "error",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLeader || savingProject) return;

    const trimmedTitle = title.trim();
    const trimmedSubtitle = subtitle.trim();
    if (!trimmedTitle || !trimmedSubtitle) {
      showToast({
        message: "Judul proyek dan deskripsi kelompok tidak boleh kosong.",
        type: "error",
      });
      return;
    }

    const parsedDeadline = new Date(mainDeadline);
    if (Number.isNaN(parsedDeadline.getTime())) {
      showToast({
        message: "Tanggal deadline utama tidak valid.",
        type: "error",
      });
      return;
    }

    setSavingProject(true);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          subtitle: trimmedSubtitle,
          mainDeadline: parsedDeadline.toISOString(),
          bannerColor,
          bannerImage,
          archived,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast({
          message: data?.error ?? "Gagal menyimpan perubahan proyek.",
          type: "error",
        });
        return;
      }

      await onRefresh();
      showToast({
        message: "Perubahan setelan proyek berhasil disimpan.",
        type: "success",
      });
    } catch {
      showToast({
        message: "Terjadi kesalahan jaringan saat menyimpan proyek.",
        type: "error",
      });
    } finally {
      setSavingProject(false);
    }
  };

  const handleCopyJoinCode = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(project.joinCode);
      } else {
        const el = document.createElement("textarea");
        el.value = project.joinCode;
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      setCopiedCode(true);
      showToast({
        message: `Kode undangan ${project.joinCode} disalin.`,
        type: "success",
      });
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      showToast({
        message: "Gagal menyalin kode undangan.",
        type: "error",
      });
    }
  };

  const addMemberByIdentifier = async (rawIdentifier: string) => {
    const trimmed = rawIdentifier.trim();
    if (!trimmed || !isLeader || addingMember) return;
    setAddingMember(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast({
          message: data?.error ?? "Gagal menambahkan anggota.",
          type: "error",
        });
        return;
      }

      setIdentifier("");
      await onRefresh();
      showToast({
        message: `${data?.member?.user?.name ?? "Anggota"} berhasil ditambahkan ke proyek.`,
        type: "success",
      });
    } catch {
      showToast({
        message: "Terjadi kesalahan jaringan saat menambahkan anggota.",
        type: "error",
      });
    } finally {
      setAddingMember(false);
    }
  };

  const handleRoleChange = async (
    member: ProjectMemberDTO,
    nextRole: MemberRole
  ) => {
    if (!isLeader || member.role === nextRole) return;
    setUpdatingMemberId(member.id);
    try {
      const res = await fetch(
        `/api/projects/${project.id}/members/${member.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: nextRole }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast({
          message: data?.error ?? "Gagal mengubah peran anggota.",
          type: "error",
        });
        return;
      }
      await onRefresh();
      showToast({
        message: `Peran ${member.user.name} diubah menjadi ${nextRole === "LEADER" ? "Ketua" : "Anggota"}.`,
        type: "success",
      });
    } catch {
      showToast({
        message: "Gagal memperbarui peran anggota.",
        type: "error",
      });
    } finally {
      setUpdatingMemberId(null);
    }
  };

  const handleConfirmKick = async () => {
    if (!memberToKick || !isLeader || kicking) return;
    setKicking(true);
    try {
      const res = await fetch(
        `/api/projects/${project.id}/members/${memberToKick.id}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast({
          message: data?.error ?? "Gagal mengeluarkan anggota.",
          type: "error",
        });
        return;
      }
      const removedName = data?.removedUserName ?? memberToKick.user.name;
      const unassignedCount = data?.unassignedCount ?? 0;
      setMemberToKick(null);
      await onRefresh();
      showToast({
        message: `${removedName} dikeluarkan. ${unassignedCount} sub-tugas kini berstatus "Belum Ada PIC".`,
        type: "info",
      });
    } catch {
      showToast({
        message: "Terjadi kesalahan jaringan saat mengeluarkan anggota.",
        type: "error",
      });
    } finally {
      setKicking(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Role Gate Banner (HF-08) */}
      {!isLeader && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-[var(--outline-variant)] bg-[var(--secondary-container)]/60 p-4 text-[var(--on-secondary-container)]"
        >
          <Lock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="text-sm">
            <p className="font-bold">Mode Hanya Baca (Anggota)</p>
            <p className="mt-0.5 text-xs sm:text-sm opacity-90">
              Hanya Ketua / Admin proyek yang dapat mengubah informasi proyek,
              foto sampul, atau menambah dan mengeluarkan anggota.
            </p>
          </div>
        </div>
      )}

      {/* Mobile Sub-Switcher (M5 / M6) */}
      <div className="flex gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileSection("info")}
          className={`inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border px-3 py-2 text-xs font-bold transition-colors duration-120 ${
            mobileSection === "info"
              ? "border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]"
              : "border-[var(--outline-variant)] bg-[var(--surface)] text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
          }`}
        >
          Info &amp; Foto Sampul
        </button>
        <button
          type="button"
          onClick={() => setMobileSection("members")}
          className={`inline-flex min-h-[44px] flex-1 items-center justify-center rounded-lg border px-3 py-2 text-xs font-bold transition-colors duration-120 ${
            mobileSection === "members"
              ? "border-[var(--primary)] bg-[var(--primary-container)] text-[var(--on-primary-container)]"
              : "border-[var(--outline-variant)] bg-[var(--surface)] text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
          }`}
        >
          Kelola Anggota (Tambah / Kick)
        </button>
      </div>

      {/* Desktop 2-column layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Section 1: Edit Info & Foto Sampul */}
        <section
          aria-labelledby="settings-info-heading"
          className={`rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-5 ${
            mobileSection === "info" ? "block" : "hidden lg:block"
          }`}
        >
          <h2
            id="settings-info-heading"
            className="font-display mb-4 text-base font-bold text-[var(--on-surface)]"
          >
            Info Proyek &amp; Foto Sampul
          </h2>

          {/* Live Banner Preview */}
          <div
            className="relative mb-4 flex h-36 flex-col justify-end overflow-hidden rounded-xl border border-[var(--outline-variant)] p-4"
            style={
              !bannerImage
                ? { backgroundColor: bannerColor || "#1967D2" }
                : undefined
            }
          >
            {bannerImage && (
              <img
                src={bannerImage}
                alt="Pratinjau foto sampul proyek"
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20"
              aria-hidden="true"
            />
            <div className="relative z-10 text-white">
              <p className="font-display truncate text-base font-bold">
                {title || "Judul Proyek"}
              </p>
              <p className="truncate text-xs text-white/90">
                {subtitle || "Nama Kelompok & Mata Kuliah"}
              </p>
            </div>
          </div>

          {/* Photo upload & color preset controls */}
          <div className="mb-5 space-y-3 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-low)] p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <label
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--on-surface)] transition-colors duration-120 ${
                  isLeader
                    ? "cursor-pointer hover:border-[var(--primary)] hover:bg-[var(--secondary-container)] hover:text-[var(--on-secondary-container)]"
                    : "cursor-not-allowed opacity-50"
                }`}
              >
                <ImagePlus
                  className="h-4 w-4 text-[var(--primary)]"
                  aria-hidden="true"
                />
                <span>
                  {uploadingImage ? "Mengunggah..." : "Unggah / Ganti Foto"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={!isLeader || uploadingImage}
                  onChange={(e) => void handleUploadBanner(e)}
                  className="sr-only"
                />
              </label>

              {bannerImage && (
                <button
                  type="button"
                  disabled={!isLeader}
                  onClick={() => setBannerImage(null)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-3.5 py-2 text-xs font-semibold text-[var(--on-status-danger-container)] transition-opacity duration-120 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Hapus Foto</span>
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--on-surface-variant)]">
                Warna Tema Classroom
              </span>
              <div className="flex flex-wrap gap-2">
                {BANNER_PRESETS.map((color) => {
                  const selected = bannerColor === color && !bannerImage;
                  return (
                    <button
                      key={color}
                      type="button"
                      disabled={!isLeader}
                      onClick={() => {
                        setBannerColor(color);
                      }}
                      aria-label={`Pilih warna sampul ${color}`}
                      aria-pressed={bannerColor === color}
                      style={{ backgroundColor: color }}
                      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 text-white transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50 ${
                        bannerColor === color
                          ? "border-[var(--on-surface)] ring-2 ring-[var(--primary)]"
                          : "border-[var(--outline-variant)]"
                      }`}
                    >
                      {(selected || bannerColor === color) && (
                        <Check
                          className="h-4 w-4 stroke-[3]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <form onSubmit={(e) => void handleSaveProject(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="settings-project-title"
                className="block text-sm font-semibold text-[var(--on-surface)]"
              >
                Judul Proyek
              </label>
              <input
                id="settings-project-title"
                type="text"
                value={title}
                disabled={!isLeader}
                onChange={(e) => setTitle(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-high)] px-3.5 py-2 text-sm text-[var(--on-surface)] focus:border-[var(--primary)] focus:outline-none disabled:bg-[var(--surface-low)] disabled:text-[var(--on-surface-variant)]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="settings-project-subtitle"
                className="block text-sm font-semibold text-[var(--on-surface)]"
              >
                Nama Kelompok &amp; Mata Kuliah
              </label>
              <input
                id="settings-project-subtitle"
                type="text"
                value={subtitle}
                disabled={!isLeader}
                onChange={(e) => setSubtitle(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-high)] px-3.5 py-2 text-sm text-[var(--on-surface)] focus:border-[var(--primary)] focus:outline-none disabled:bg-[var(--surface-low)] disabled:text-[var(--on-surface-variant)]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="settings-project-deadline"
                className="block text-sm font-semibold text-[var(--on-surface)]"
              >
                Deadline Utama Proyek
              </label>
              <input
                id="settings-project-deadline"
                type="datetime-local"
                value={mainDeadline}
                disabled={!isLeader}
                onChange={(e) => setMainDeadline(e.target.value)}
                className="font-mono-tabular min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-high)] px-3.5 py-2 text-sm text-[var(--on-surface)] focus:border-[var(--primary)] focus:outline-none disabled:bg-[var(--surface-low)] disabled:text-[var(--on-surface-variant)]"
              />
            </div>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-low)] px-3.5 py-2 text-sm font-semibold text-[var(--on-surface)]">
              <input
                type="checkbox"
                checked={archived}
                disabled={!isLeader}
                onChange={(e) => setArchived(e.target.checked)}
                className="h-5 w-5 rounded border-[var(--outline-variant)] text-[var(--primary-container)] disabled:opacity-50"
              />
              <span>Arsipkan Proyek (pindahkan ke menu Arsip)</span>
            </label>

            <button
              type="submit"
              disabled={!isLeader || savingProject}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[var(--primary-container)] px-4 py-2.5 text-sm font-semibold text-[var(--on-primary-container)] transition-opacity duration-120 hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>
                {savingProject ? "Menyimpan..." : "Simpan Perubahan Proyek"}
              </span>
            </button>
          </form>
        </section>

        {/* Section 2: Kelola Anggota (Tambah / Kick) */}
        <section
          aria-labelledby="settings-members-heading"
          className={`space-y-5 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] p-5 ${
            mobileSection === "members" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="flex items-center gap-2">
            <Users
              className="h-5 w-5 text-[var(--primary)]"
              aria-hidden="true"
            />
            <h2
              id="settings-members-heading"
              className="font-display text-base font-bold text-[var(--on-surface)]"
            >
              Kelola Anggota (Tambah / Kick)
            </h2>
          </div>

          {/* Join Code Box */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-lowest)] p-3.5">
            <div>
              <span className="block text-xs font-semibold text-[var(--on-surface-variant)]">
                Kode Undangan Proyek
              </span>
              <span className="font-mono-tabular text-base font-bold tracking-wider text-[var(--on-surface)]">
                {project.joinCode}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyJoinCode()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--primary)] transition-colors duration-120 hover:bg-[var(--secondary-container)] hover:text-[var(--on-secondary-container)]"
            >
              {copiedCode ? (
                <>
                  <Check
                    className="h-4 w-4 text-[var(--status-success)]"
                    aria-hidden="true"
                  />
                  <span className="text-[var(--on-status-success-container)]">
                    Tersalin!
                  </span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Salin Kode Undangan</span>
                </>
              )}
            </button>
          </div>

          {/* Add Member Form + Quick-Pick Suggestions */}
          <div className="space-y-3 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-low)] p-3.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void addMemberByIdentifier(identifier);
              }}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <label htmlFor="add-member-identifier" className="sr-only">
                NIM atau Email mahasiswa
              </label>
              <input
                id="add-member-identifier"
                type="text"
                value={identifier}
                disabled={!isLeader || addingMember}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="NIM / Email mahasiswa..."
                className="min-h-[44px] flex-1 rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-high)] px-3.5 py-2 text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-variant)]/75 focus:border-[var(--primary)] focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!isLeader || addingMember || !identifier.trim()}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--primary-container)] px-4 py-2 text-sm font-semibold text-[var(--on-primary-container)] transition-opacity duration-120 hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>{addingMember ? "Menambah..." : "Tambah Anggota"}</span>
              </button>
            </form>

            {isLeader && nonMemberSuggestions.length > 0 && (
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[var(--on-surface-variant)]">
                  Tambah cepat mahasiswa terdaftar:
                </span>
                <div className="flex flex-wrap gap-2">
                  {nonMemberSuggestions.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      disabled={addingMember}
                      onClick={() =>
                        void addMemberByIdentifier(u.nim ?? u.email)
                      }
                      className="font-mono-tabular inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--status-progress-border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--on-secondary-container)] transition-colors duration-120 hover:bg-[var(--secondary-container)] disabled:opacity-60"
                    >
                      <PlusBadge />
                      <span>
                        {u.name} ({u.nim ?? u.email})
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Member List with Role Selector & Kick */}
          <div className="space-y-2.5">
            <h3 className="tabular-nums text-xs font-bold uppercase tracking-wide text-[var(--on-surface-variant)]">
              Daftar Anggota ({project.members.length})
            </h3>
            <ul className="space-y-2.5">
              {project.members.map((m) => {
                const isSoleLeader = m.role === "LEADER" && leaderCount <= 1;
                const isBusy = updatingMemberId === m.id;
                return (
                  <li
                    key={m.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-low)] p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                        style={{ backgroundColor: m.user.avatarColor }}
                        aria-hidden="true"
                      >
                        {m.user.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[var(--on-surface)]">
                          {m.user.name}
                        </p>
                        <p className="font-mono-tabular truncate text-xs text-[var(--on-surface-variant)]">
                          {m.user.nim ? `${m.user.nim} • ` : ""}
                          {m.taskCount} sub-tugas
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Peran untuk ${m.user.name}`}
                        value={m.role}
                        disabled={!isLeader || isSoleLeader || isBusy}
                        onChange={(e) =>
                          void handleRoleChange(m, e.target.value as MemberRole)
                        }
                        className="min-h-[44px] rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-high)] px-3 text-xs font-semibold text-[var(--on-surface)] disabled:opacity-60"
                      >
                        <option value="LEADER">Ketua</option>
                        <option value="MEMBER">Anggota</option>
                      </select>

                      <button
                        type="button"
                        disabled={!isLeader || isSoleLeader}
                        onClick={() => setMemberToKick(m)}
                        title={
                          isSoleLeader
                            ? "Tidak dapat mengeluarkan satu-satunya Ketua proyek"
                            : `Keluarkan ${m.user.name}`
                        }
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-3 py-2 text-xs font-bold text-[var(--on-status-danger-container)] transition-opacity duration-120 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <UserMinus className="h-4 w-4" aria-hidden="true" />
                        <span>Keluarkan</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <p className="flex items-start gap-2 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-low)] p-3 text-xs text-[var(--on-surface-variant)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Mengeluarkan anggota tidak menghapus sub-tugasnya; tugas mereka
                otomatis berubah menjadi &ldquo;Belum Ada PIC&rdquo; agar tetap
                terpantau kelompok.
              </span>
            </p>
          </div>
        </section>
      </div>

      {/* Kick Confirmation Dialog (R-02, HF-08) */}
      <ConfirmDialog
        open={Boolean(memberToKick)}
        variant="danger"
        loading={kicking}
        title={
          memberToKick
            ? `Keluarkan ${memberToKick.user.name}?`
            : "Keluarkan Anggota?"
        }
        description={
          memberToKick
            ? `Keluarkan ${memberToKick.user.name} dari proyek ini? ${memberToKick.taskCount} sub-tugas milik ${memberToKick.user.name} tidak akan terhapus, melainkan otomatis berstatus 'Belum Ada PIC' (R-02).`
            : ""
        }
        confirmLabel="Ya, Keluarkan Anggota"
        cancelLabel="Batal"
        onConfirm={handleConfirmKick}
        onCancel={() => {
          if (!kicking) setMemberToKick(null);
        }}
      />
    </div>
  );
}

function PlusBadge() {
  return (
    <span
      className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--primary-container)] text-xs font-bold text-[var(--on-primary-container)]"
      aria-hidden="true"
    >
      +
    </span>
  );
}
