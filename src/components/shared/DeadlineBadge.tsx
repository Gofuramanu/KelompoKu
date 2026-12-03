"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { getDeadlineMeta } from "@/lib/status";

interface DeadlineBadgeProps {
  dueDate: string;
  isDone?: boolean;
  compact?: boolean;
  className?: string;
}

export function DeadlineBadge({
  dueDate,
  isDone = false,
  compact = false,
  className = "",
}: DeadlineBadgeProps) {
  const meta = getDeadlineMeta(dueDate, isDone);

  const pillClasses: Record<string, string> = {
    overdue:
      "border-[var(--status-danger-border)] bg-[var(--status-danger-container)] text-[var(--on-status-danger-container)]",
    today:
      "border-[var(--status-danger-border)] bg-[var(--status-danger-container)] text-[var(--on-status-danger-container)]",
    h1: "border-[var(--status-warning-border)] bg-[var(--status-warning-container)] text-[var(--on-status-warning-container)]",
    soon: "border-[var(--status-progress-border)] bg-[var(--status-progress-container)] text-[var(--on-status-progress-container)]",
  };

  return (
    <span
      className={`inline-flex flex-wrap items-center gap-1.5 text-xs ${className}`}
    >
      <span className="inline-flex items-center gap-1 font-medium text-[var(--on-surface-variant)] tabular-nums">
        {isDone ? (
          <CheckCircle2
            className="h-3.5 w-3.5 shrink-0 text-[var(--status-success)]"
            aria-hidden="true"
          />
        ) : (
          <Clock
            className="h-3.5 w-3.5 shrink-0 text-[var(--on-surface-variant)]"
            aria-hidden="true"
          />
        )}
        <span>{meta.label}</span>
      </span>

      {!compact && meta.badgeText && (
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold leading-tight tabular-nums ${
            pillClasses[meta.urgency] ??
            "border-[var(--outline-variant)] bg-[var(--surface-high)] text-[var(--on-surface-variant)]"
          }`}
        >
          {meta.urgency === "overdue" ? (
            <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
          ) : (
            <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
          )}
          <span>{meta.badgeText}</span>
        </span>
      )}

      {compact && meta.badgeText && (
        <span
          className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
            pillClasses[meta.urgency] ??
            "border-[var(--outline-variant)] bg-[var(--surface-high)] text-[var(--on-surface-variant)]"
          }`}
        >
          {meta.badgeText}
        </span>
      )}
    </span>
  );
}
