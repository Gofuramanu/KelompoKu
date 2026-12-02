import type { ProjectDetailDTO, TaskStatus } from "@/types/domain";

export type StatusIconKey =
  | "square-dashed"
  | "refresh-cw"
  | "alert-triangle"
  | "check-circle";

export interface StatusConfigItem {
  key: TaskStatus;
  label: string;
  shortLabel: string;
  bg: string;
  text: string;
  accent: string;
  border: string;
  iconKey: StatusIconKey;
}

export const STATUS_CONFIG: Record<TaskStatus, StatusConfigItem> = {
  TODO: {
    key: "TODO",
    label: "Belum Mulai",
    shortLabel: "Belum Mulai",
    bg: "#FCE8E6",
    text: "#B3261E",
    accent: "#D93025",
    border: "#F2B8B5",
    iconKey: "square-dashed",
  },
  IN_PROGRESS: {
    key: "IN_PROGRESS",
    label: "Sedang Dikerjakan",
    shortLabel: "Dikerjakan",
    bg: "#E8F0FE",
    text: "#1558B0",
    accent: "#1A73E8",
    border: "#AECBFA",
    iconKey: "refresh-cw",
  },
  REVIEW_OR_BLOCKED: {
    key: "REVIEW_OR_BLOCKED",
    label: "Butuh Dicek / Kendala",
    shortLabel: "Butuh Dicek",
    bg: "#FEF7E0",
    text: "#7A4B00",
    accent: "#F9AB00",
    border: "#F9AB00",
    iconKey: "alert-triangle",
  },
  DONE: {
    key: "DONE",
    label: "Selesai Final",
    shortLabel: "Selesai Final",
    bg: "#E6F4EA",
    text: "#137333",
    accent: "#1E8E3E",
    border: "#A8DAB5",
    iconKey: "check-circle",
  },
};

export const BANNER_PRESETS = [
  "#1967D2",
  "#007B83",
  "#137333",
  "#E37400",
  "#7627BB",
  "#3C4043",
] as const;

export type DeadlineUrgency =
  | "overdue"
  | "today"
  | "h1"
  | "soon"
  | "normal"
  | "done";

export interface DeadlineMeta {
  label: string;
  badgeText: string | null;
  urgency: DeadlineUrgency;
  formattedDate: string;
}

const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function pad2(n: number): string {
  return n.toString().padStart(2, "0");
}

function startOfLocalDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function getDeadlineMeta(
  isoDate: string,
  isDone = false
): DeadlineMeta {
  const target = new Date(isoDate);
  if (Number.isNaN(target.getTime())) {
    return {
      label: "-",
      badgeText: null,
      urgency: isDone ? "done" : "normal",
      formattedDate: "-",
    };
  }

  const now = new Date();
  const timeStr = `${pad2(target.getHours())}:${pad2(target.getMinutes())}`;
  const formattedDate = `${target.getDate()} ${MONTH_SHORT_ID[target.getMonth()]} ${target.getFullYear()}, ${timeStr}`;

  const diffDays = Math.round(
    (startOfLocalDay(target) - startOfLocalDay(now)) / 86_400_000
  );

  let label = formattedDate;
  if (diffDays === 0) {
    label = `Hari Ini, ${timeStr}`;
  } else if (diffDays === 1) {
    label = `Besok, ${timeStr}`;
  } else if (diffDays === -1) {
    label = `Kemarin, ${timeStr}`;
  }

  if (isDone) {
    return {
      label,
      badgeText: null,
      urgency: "done",
      formattedDate,
    };
  }

  if (target.getTime() < now.getTime()) {
    return {
      label,
      badgeText: "Terlewat",
      urgency: "overdue",
      formattedDate,
    };
  }

  if (diffDays === 0) {
    return {
      label,
      badgeText: "Hari Ini",
      urgency: "today",
      formattedDate,
    };
  }

  if (diffDays === 1) {
    return {
      label,
      badgeText: "H-1",
      urgency: "h1",
      formattedDate,
    };
  }

  if (diffDays <= 3) {
    return {
      label,
      badgeText: `H-${diffDays}`,
      urgency: "soon",
      formattedDate,
    };
  }

  return {
    label,
    badgeText: null,
    urgency: "normal",
    formattedDate,
  };
}

export function generateWhatsAppSummary(project: ProjectDetailDTO): string {
  const total = project.subTasks.length;
  const doneTasks = project.subTasks.filter((t) => t.status === "DONE");
  const pct = total > 0 ? Math.round((doneTasks.length / total) * 100) : 0;
  const mainDeadlineMeta = getDeadlineMeta(
    project.mainDeadline,
    doneTasks.length === total && total > 0
  );

  const urgentTasks = project.subTasks.filter((t) => {
    if (t.status === "DONE") return false;
    const meta = getDeadlineMeta(t.dueDate, false);
    return (
      !t.assigneeId ||
      t.hasBlocker ||
      meta.urgency === "overdue" ||
      meta.urgency === "today" ||
      meta.urgency === "h1"
    );
  });

  const urgentIds = new Set(urgentTasks.map((t) => t.id));
  const otherPendingTasks = project.subTasks.filter(
    (t) => t.status !== "DONE" && !urgentIds.has(t.id)
  );

  const lines: string[] = [
    `*[UPDATE PROGRES] ${project.title}*`,
    `${project.subtitle}`,
    `📊 Progres: *${doneTasks.length}/${total} tugas selesai (${pct}%)*`,
    `⏰ Deadline Utama: ${mainDeadlineMeta.label}${mainDeadlineMeta.badgeText ? ` (${mainDeadlineMeta.badgeText})` : ""}`,
    `🔑 Kode Gabung: ${project.joinCode}`,
    "",
  ];

  lines.push("🔴 *Mendesak / Belum Ada PIC / Kendala:*");
  if (urgentTasks.length === 0) {
    lines.push("- Tidak ada item mendesak.");
  } else {
    for (const task of urgentTasks) {
      const pic = task.assignee ? task.assignee.name : "Belum Ada PIC";
      const dl = getDeadlineMeta(task.dueDate, false);
      const statusText = STATUS_CONFIG[task.status].shortLabel;
      const blockerText =
        task.hasBlocker && task.blockerNote
          ? ` | Kendala: ${task.blockerNote}`
          : task.blockerNote
            ? ` | Catatan: ${task.blockerNote}`
            : "";
      lines.push(
        `- ${task.title} [${statusText}] — PIC: ${pic} (${dl.label}${dl.badgeText ? `, ${dl.badgeText}` : ""})${blockerText}`
      );
    }
  }

  lines.push("");
  lines.push("🟡 *Menunggu Cek / Lainnya:*");
  if (otherPendingTasks.length === 0) {
    lines.push("- Tidak ada tugas tertunda lainnya.");
  } else {
    for (const task of otherPendingTasks) {
      const pic = task.assignee ? task.assignee.name : "Belum Ada PIC";
      const dl = getDeadlineMeta(task.dueDate, false);
      const statusText = STATUS_CONFIG[task.status].shortLabel;
      const noteText = task.blockerNote ? ` | Catatan: ${task.blockerNote}` : "";
      lines.push(
        `- ${task.title} [${statusText}] — PIC: ${pic} (${dl.label})${noteText}`
      );
    }
  }

  lines.push("");
  lines.push("🟢 *Selesai Final:*");
  if (doneTasks.length === 0) {
    lines.push("- Belum ada tugas yang selesai final.");
  } else {
    for (const task of doneTasks) {
      const pic = task.assignee ? task.assignee.name : "Tanpa PIC";
      lines.push(`- ${task.title} — PIC: ${pic}`);
    }
  }

  return lines.join("\n");
}
