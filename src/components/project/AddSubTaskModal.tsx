"use client";

import React, { useEffect, useState } from "react";
import { Calendar, HelpCircle, Link2, Plus, X } from "lucide-react";
import { useToast } from "@/components/shared/AppProviders";
import type { ProjectMemberDTO } from "@/types/domain";

export interface AddSubTaskModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  members: ProjectMemberDTO[];
  defaultAssigneeId?: string | null;
  onCreated: () => Promise<void> | void;
}

type DatePreset = "today" | "h1" | "h3" | "custom";

function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getPresetDateInputValue(preset: Exclude<DatePreset, "custom">): string {
  const now = new Date();
  const offset = preset === "today" ? 0 : preset === "h1" ? 1 : 3;
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offset,
    23,
    59,
    0,
    0
  );
  return toLocalDateTimeInputValue(target);
}

export function AddSubTaskModal({
  open,
  onClose,
  projectId,
  members,
  defaultAssigneeId,
  onCreated,
}: AddSubTaskModalProps) {
  if (!open) return null;

  return (
    <AddSubTaskModalContent
      key={defaultAssigneeId ?? "__unassigned__"}
      onClose={onClose}
      projectId={projectId}
      members={members}
      defaultAssigneeId={defaultAssigneeId}
      onCreated={onCreated}
    />
  );
}

function AddSubTaskModalContent({
  onClose,
  projectId,
  members,
  defaultAssigneeId,
  onCreated,
}: Omit<AddSubTaskModalProps, "open">) {
  const { showToast } = useToast();
  const [title, setTitle] = useState("");
  const [assigneeId, setAssigneeId] = useState<string | null>(
    defaultAssigneeId !== undefined ? defaultAssigneeId : null
  );
  const [datePreset, setDatePreset] = useState<DatePreset>("h3");
  const [dueDateInput, setDueDateInput] = useState(() =>
    getPresetDateInputValue("h3")
  );
  const [docUrl, setDocUrl] = useState("");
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

  const handleSelectPreset = (preset: DatePreset) => {
    setDatePreset(preset);
    if (preset !== "custom") {
      setDueDateInput(getPresetDateInputValue(preset));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setErrorMsg("Nama sub-tugas wajib diisi.");
      return;
    }

    const parsedDate = new Date(dueDateInput);
    if (Number.isNaN(parsedDate.getTime())) {
      setErrorMsg("Pilih tenggat waktu yang valid.");
      return;
    }

    let normalizedDocUrl: string | null = null;
    const trimmedUrl = docUrl.trim();
    if (trimmedUrl) {
      if (/^https?:\/\//i.test(trimmedUrl)) {
        normalizedDocUrl = trimmedUrl;
      } else if (trimmedUrl.includes(".")) {
        normalizedDocUrl = `https://${trimmedUrl}`;
      } else {
        setErrorMsg(
          "Format tautan dokumen tidak valid (contoh: https://docs.google.com/...)."
        );
        return;
      }
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/subtasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          assigneeId,
          dueDate: parsedDate.toISOString(),
          docUrl: normalizedDocUrl,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data?.error ?? "Gagal menambahkan sub-tugas.");
        return;
      }

      await onCreated();
      showToast({
        message: `Sub-tugas "${trimmedTitle}" berhasil ditambahkan.`,
        type: "success",
      });
      onClose();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat menyimpan sub-tugas.");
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
        aria-labelledby="add-subtask-modal-title"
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
          <div>
            <h2
              id="add-subtask-modal-title"
              className="font-display text-lg font-bold text-[var(--on-surface)]"
            >
              Tambah Sub-Tugas Baru
            </h2>
            <p className="text-xs text-[var(--on-surface-variant)]">
              Cepat &amp; jelas: isi judul, pilih PIC, dan tentukan tenggat.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Tutup modal tambah sub-tugas"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[var(--on-surface-variant)] transition-colors duration-120 hover:bg-[var(--surface-highest)] hover:text-[var(--on-surface)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-1 flex-col overflow-y-auto"
        >
          <div className="flex-1 space-y-5 p-5">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-4 py-3 text-sm font-medium text-[var(--on-status-danger-container)]"
              >
                {errorMsg}
              </div>
            )}

            {/* 1. Nama Sub-Tugas (Wajib) */}
            <div className="space-y-1.5">
              <label
                htmlFor="subtask-title-input"
                className="block text-sm font-semibold text-[var(--on-surface)]"
              >
                Nama Sub-Tugas (Wajib){" "}
                <span className="text-[var(--status-danger)]">*</span>
              </label>
              <input
                id="subtask-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Buat Slide Presentasi Pitch 7 Menit"
                autoFocus
                required
                className="min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-high)] px-3.5 py-2.5 text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-variant)]/75 focus:border-[var(--primary)] focus:outline-none"
              />
            </div>

            {/* 2. Penanggung Jawab / PIC (Wajib) */}
            <div className="space-y-2">
              <span className="block text-sm font-semibold text-[var(--on-surface)]">
                Penanggung Jawab / PIC (Wajib){" "}
                <span className="text-[var(--status-danger)]">*</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {members.map((m) => {
                  const selected = assigneeId === m.userId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setAssigneeId(m.userId)}
                      aria-pressed={selected}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors duration-120 ${
                        selected
                          ? "border-[var(--primary)] bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                          : "border-[var(--outline-variant)] bg-[var(--surface-low)] text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
                      }`}
                    >
                      <span
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: m.user.avatarColor }}
                        aria-hidden="true"
                      >
                        {m.user.initials}
                      </span>
                      <span>{m.user.name}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setAssigneeId(null)}
                  aria-pressed={assigneeId === null}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border border-dashed px-3.5 py-2 text-sm font-semibold transition-colors duration-120 ${
                    assigneeId === null
                      ? "border-[var(--status-danger)] bg-[var(--status-danger-container)] text-[var(--on-status-danger-container)]"
                      : "border-[var(--outline-variant)] bg-[var(--surface-low)] text-[var(--on-surface-variant)] hover:bg-[var(--surface-high)]"
                  }`}
                >
                  <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Belum Ada PIC</span>
                </button>
              </div>
            </div>

            {/* 3. Tenggat Waktu (Wajib) */}
            <div className="space-y-2">
              <span className="block text-sm font-semibold text-[var(--on-surface)]">
                Tenggat Waktu (Wajib){" "}
                <span className="text-[var(--status-danger)]">*</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "today", label: "Hari Ini" },
                    { id: "h1", label: "Besok (H-1)" },
                    { id: "h3", label: "3 Hari Lagi" },
                    { id: "custom", label: "Pilih Tgl..." },
                  ] as const
                ).map((preset) => {
                  const active = datePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset.id)}
                      aria-pressed={active}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors duration-120 ${
                        active
                          ? "border-[var(--primary)] bg-[var(--secondary-container)] text-[var(--on-secondary-container)]"
                          : "border-[var(--outline-variant)] bg-[var(--surface-low)] text-[var(--on-surface)] hover:bg-[var(--surface-high)]"
                      }`}
                    >
                      <Calendar
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>

              {datePreset === "custom" && (
                <div className="pt-1">
                  <label
                    htmlFor="subtask-custom-date"
                    className="mb-1 block text-xs font-medium text-[var(--on-surface-variant)]"
                  >
                    Tanggal &amp; Jam Tenggat
                  </label>
                  <input
                    id="subtask-custom-date"
                    type="datetime-local"
                    value={dueDateInput}
                    onChange={(e) => setDueDateInput(e.target.value)}
                    required
                    className="font-mono-tabular min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-high)] px-3.5 py-2 text-sm text-[var(--on-surface)] focus:border-[var(--primary)] focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* 4. Tautan Dokumen / GitHub (Opsional) */}
            <div className="space-y-1.5">
              <label
                htmlFor="subtask-doc-url"
                className="flex items-center gap-1.5 text-sm font-semibold text-[var(--on-surface)]"
              >
                <Link2
                  className="h-4 w-4 text-[var(--on-surface-variant)]"
                  aria-hidden="true"
                />
                <span>Tautan Dokumen / GitHub (Opsional)</span>
              </label>
              <input
                id="subtask-doc-url"
                type="text"
                inputMode="url"
                value={docUrl}
                onChange={(e) => setDocUrl(e.target.value)}
                placeholder="https://docs.google.com/... atau https://github.com/..."
                className="min-h-[44px] w-full rounded-lg border border-[var(--outline-variant)] bg-[var(--surface-high)] px-3.5 py-2.5 text-sm text-[var(--on-surface)] placeholder:text-[var(--on-surface-variant)]/75 focus:border-[var(--primary)] focus:outline-none"
              />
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
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? "Menyimpan..." : "Simpan Sub-Tugas"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
