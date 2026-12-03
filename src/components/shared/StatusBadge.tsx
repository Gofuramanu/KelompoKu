"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  SquareDashed,
} from "lucide-react";
import { STATUS_CONFIG } from "@/lib/status";
import type { TaskStatus } from "@/types/domain";

interface StatusBadgeProps {
  status: TaskStatus;
  hasBlocker?: boolean;
  compact?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  title?: string;
}

const STATUS_CLASSES: Record<TaskStatus, string> = {
  TODO: "bg-[var(--status-danger-container)] text-[var(--on-status-danger-container)] border-[var(--status-danger-border)]",
  IN_PROGRESS:
    "bg-[var(--status-progress-container)] text-[var(--on-status-progress-container)] border-[var(--status-progress-border)]",
  REVIEW_OR_BLOCKED:
    "bg-[var(--status-warning-container)] text-[var(--on-status-warning-container)] border-[var(--status-warning-border)]",
  DONE: "bg-[var(--status-success-container)] text-[var(--on-status-success-container)] border-[var(--status-success-border)]",
};

function renderStatusIcon(iconKey: string, className: string) {
  switch (iconKey) {
    case "square-dashed":
      return <SquareDashed className={className} aria-hidden="true" />;
    case "refresh-cw":
      return <RefreshCw className={className} aria-hidden="true" />;
    case "alert-triangle":
      return <AlertTriangle className={className} aria-hidden="true" />;
    case "check-circle":
      return <CheckCircle2 className={className} aria-hidden="true" />;
    default:
      return <SquareDashed className={className} aria-hidden="true" />;
  }
}

export function StatusBadge({
  status,
  hasBlocker = false,
  compact = false,
  onClick,
  disabled = false,
  className = "",
  title,
}: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status];
  const showBlockerBadge =
    hasBlocker &&
    (status === "IN_PROGRESS" || status === "REVIEW_OR_BLOCKED");

  const labelText = compact ? cfg.shortLabel : cfg.label;
  const colorClasses = STATUS_CLASSES[status];

  const content = (
    <>
      {renderStatusIcon(cfg.iconKey, "h-4 w-4 shrink-0")}
      <span className="whitespace-nowrap">{labelText}</span>
      {showBlockerBadge && (
        <span
          className="inline-flex items-center gap-1 rounded-full border border-[var(--status-danger-border)] bg-[var(--status-danger-container)] px-1.5 py-0.5 text-[11px] font-bold leading-none text-[var(--on-status-danger-container)]"
          aria-label="Memiliki kendala"
        >
          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Kendala</span>
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        title={
          title ?? `Status: ${cfg.label}${showBlockerBadge ? " (Kendala)" : ""}`
        }
        className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-opacity duration-120 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 ${colorClasses} ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <span
      title={
        title ?? `Status: ${cfg.label}${showBlockerBadge ? " (Kendala)" : ""}`
      }
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${colorClasses} ${
        compact ? "px-2.5 py-1 text-xs" : "min-h-[32px] px-3 py-1 text-xs"
      } ${className}`}
    >
      {content}
    </span>
  );
}
