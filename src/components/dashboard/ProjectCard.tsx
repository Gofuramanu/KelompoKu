"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  CheckCircle2,
  Crown,
  HelpCircle,
  Users,
} from "lucide-react";
import { DeadlineBadge } from "@/components/shared/DeadlineBadge";
import type { ProjectSummaryDTO } from "@/types/domain";

export interface ProjectCardProps {
  project: ProjectSummaryDTO;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const pct =
    project.totalTasks > 0
      ? Math.round((project.completedTasks / project.totalTasks) * 100)
      : 0;

  const allDone =
    project.totalTasks > 0 && project.completedTasks === project.totalTasks;

  const coordinatorLabel = project.leader
    ? `Koord: ${project.leader.name.split(" ")[0]}`
    : "Tanpa Koord";

  const hasCoordInSubtitle = project.subtitle
    .toLowerCase()
    .includes("koord");

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[var(--outline-variant)] bg-[var(--surface)] transition-colors duration-150 hover:bg-[var(--surface-high)]">
      {/* Banner Header */}
      <div
        className="relative h-28 w-full shrink-0"
        style={{
          backgroundColor: project.bannerColor || "#1967D2",
        }}
      >
        {project.bannerImage && (
          <img
            src={project.bannerImage}
            alt={`Sampul proyek ${project.title}`}
            className="h-full w-full object-cover"
          />
        )}
        <div
          className={`absolute inset-0 ${
            project.bannerImage
              ? "bg-gradient-to-t from-black/80 via-black/45 to-black/25"
              : "bg-gradient-to-t from-black/45 via-black/15 to-transparent"
          }`}
          aria-hidden="true"
        />

        <div className="relative z-10 flex h-full flex-col justify-between p-4 pr-16">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
              {project.myRole === "LEADER" ? (
                <>
                  <Crown className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Ketua</span>
                </>
              ) : (
                <>
                  <Users className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Anggota</span>
                </>
              )}
            </span>
            {project.archived && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-[#202124]">
                <Archive className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Arsip</span>
              </span>
            )}
          </div>

          <div className="min-w-0">
            <Link
              href={`/projects/${project.id}`}
              className="font-display block truncate text-base font-bold text-white hover:underline sm:text-lg"
            >
              {project.title}
            </Link>
            <p className="truncate text-xs font-medium text-white/90">
              {hasCoordInSubtitle
                ? project.subtitle
                : `${project.subtitle} • ${coordinatorLabel}`}
            </p>
          </div>
        </div>

        {/* Overlapping Google Classroom Coordinator Avatar */}
        {project.leader && (
          <div
            title={`Koordinator: ${project.leader.name}`}
            className="absolute -bottom-6 right-4 z-20 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[var(--surface)] text-base font-bold text-white transition-colors duration-150 group-hover:border-[var(--surface-high)]"
            style={{ backgroundColor: project.leader.avatarColor }}
          >
            {project.leader.initials}
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col gap-3 px-4 pt-8 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <DeadlineBadge
            dueDate={project.nearestDeadline ?? project.mainDeadline}
            isDone={allDone}
          />
          <span className="tabular-nums text-xs font-medium text-[var(--on-surface-variant)]">
            {project.memberCount} Anggota
          </span>
        </div>

        {/* Progress Bar */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="tabular-nums font-semibold text-[var(--on-surface)]">
              {project.completedTasks} / {project.totalTasks} Selesai
            </span>
            <span className="tabular-nums font-bold text-[var(--on-surface-variant)]">
              {pct}%
            </span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-highest)]"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progres ${project.title}: ${pct}%`}
          >
            <div
              className={`h-full rounded-full transition-all ${
                allDone
                  ? "bg-[var(--status-success)]"
                  : "bg-[var(--primary-container)]"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Semantic Warning Badges (Icon + Text for WCAG 1.4.1) */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {project.unassignedCount > 0 && (
            <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-2.5 py-1 text-xs font-semibold text-[var(--on-status-danger-container)]">
              <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{project.unassignedCount} Belum Ada PIC</span>
            </span>
          )}
          {project.blockerCount > 0 && (
            <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-container)] px-2.5 py-1 text-xs font-semibold text-[var(--on-status-warning-container)]">
              <AlertTriangle
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{project.blockerCount} Kendala / Cek</span>
            </span>
          )}
          {project.unassignedCount === 0 && project.blockerCount === 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-success-border)] bg-[var(--status-success-container)] px-2.5 py-1 text-xs font-semibold text-[var(--on-status-success-container)]">
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>{allDone ? "Semua Selesai" : "PIC Terjadwal"}</span>
            </span>
          )}
        </div>
      </div>

      {/* Card Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--outline-variant)] bg-[var(--surface-low)] px-3 py-2">
        <Link
          href={`/projects/${project.id}?tab=overview`}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg px-3 text-xs font-semibold text-[var(--on-surface-variant)] transition-colors hover:bg-[var(--surface-highest)] hover:text-[var(--on-surface)]"
        >
          Ringkasan
        </Link>
        <Link
          href={`/projects/${project.id}?tab=subtasks`}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold text-[var(--primary)] transition-colors hover:bg-[var(--secondary-container)] hover:text-[var(--on-secondary-container)]"
        >
          <span>Sub-Tugas</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
