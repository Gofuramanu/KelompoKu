import { NextResponse } from "next/server";
import type { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getDatabaseDiagnostics, prisma } from "@/lib/prisma";
import type {
  ActivityLogDTO,
  MemberRole,
  ProjectDetailDTO,
  ProjectMemberDTO,
  ProjectSummaryDTO,
  SubTaskDTO,
  TaskStatus,
  UserDTO,
} from "@/types/domain";

export const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  nim: true,
  avatarColor: true,
  initials: true,
} as const;

const CLASSROOM_COLORS = [
  "#1A73E8",
  "#1E8E3E",
  "#E37400",
  "#007B83",
  "#8E24AA",
  "#D93025",
  "#1967D2",
] as const;

export function pickClassroomColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return CLASSROOM_COLORS[hash % CLASSROOM_COLORS.length];
}

export function deriveInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function deriveNameFromEmail(email: string): string {
  const prefix = email.split("@")[0] || "Mahasiswa";
  const cleaned = prefix
    .replace(/\.[0-9]+$/, "")
    .replace(/[._-]+/g, " ")
    .trim();
  if (!cleaned) return "Mahasiswa UNY";
  return cleaned
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export function getRequestOrigin(request: Request): string {
  const reqUrl = new URL(request.url);
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();

  if (forwardedHost) {
    const proto = forwardedProto || reqUrl.protocol.replace(":", "") || "https";
    return `${proto}://${forwardedHost}`;
  }

  return reqUrl.origin;
}

export async function requireAuth(): Promise<
  { user: UserDTO; error?: never } | { user?: never; error: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Sesi tidak valid. Silakan masuk terlebih dahulu." },
        { status: 401 }
      ),
    };
  }
  return { user };
}

export async function parseJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>
): Promise<
  { data: T; error?: never } | { data?: never; error: NextResponse }
> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return {
      error: NextResponse.json(
        { error: "Format payload JSON tidak valid." },
        { status: 400 }
      ),
    };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      error: NextResponse.json(
        { error: firstIssue?.message || "Data masukan tidak valid." },
        { status: 400 }
      ),
    };
  }

  return { data: parsed.data };
}

export function getDatabaseErrorMessage(
  err: unknown,
  fallbackMessage: string
): string {
  const diag = getDatabaseDiagnostics();

  if (!diag.configured) {
    return "DATABASE_URL belum diatur di Environment Variables Vercel.";
  }

  if (diag.isExamplePlaceholder) {
    return "DATABASE_URL di Vercel masih berisi URL contoh (ep-cool-rain-123456). Ganti dengan URL Neon asli Anda di Vercel Settings -> Environment Variables lalu Redeploy.";
  }

  if (!diag.protocolValid) {
    return "Format DATABASE_URL di Vercel tidak valid (pastikan diawali postgresql:// tanpa tanda kutip atau kata psql).";
  }

  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code)
      : "";
  const msg = err instanceof Error ? err.message : String(err);

  if (code === "P2021" || msg.includes("does not exist")) {
    return "Tabel database belum dibuat. Jalankan npx prisma db push dan npx prisma db seed ke database produksi.";
  }

  const diagSuffix = `[Kode: ${code || "DB_CONN"} | Host: ${diag.host ?? "unknown"}]`;

  if (
    code === "P1000" ||
    code === "P1001" ||
    code === "P1002" ||
    msg.includes("Can't reach database") ||
    msg.includes("Authentication failed") ||
    msg.includes("Error validating datasource")
  ) {
    return `Gagal terhubung ke database PostgreSQL. Periksa kembali nilai DATABASE_URL di Environment Variables. ${diagSuffix}`;
  }

  return `${fallbackMessage} ${diagSuffix}`;
}

export function handleDatabaseError(
  err: unknown,
  fallbackMessage: string
): NextResponse {
  console.error("[API_ERROR]", err);
  const message = getDatabaseErrorMessage(err, fallbackMessage);
  return NextResponse.json({ error: message }, { status: 500 });
}

export function emptyStatusBreakdown(): Record<TaskStatus, number> {
  return {
    TODO: 0,
    IN_PROGRESS: 0,
    REVIEW_OR_BLOCKED: 0,
    DONE: 0,
  };
}

export function serializeSubTask(task: {
  id: string;
  projectId: string;
  title: string;
  status: string;
  hasBlocker: boolean;
  blockerNote: string | null;
  docUrl: string | null;
  dueDate: Date;
  assigneeId: string | null;
  assignee: UserDTO | null;
  createdAt: Date;
  updatedAt: Date;
}): SubTaskDTO {
  return {
    id: task.id,
    projectId: task.projectId,
    title: task.title,
    status: task.status as TaskStatus,
    hasBlocker: task.hasBlocker,
    blockerNote: task.blockerNote,
    docUrl: task.docUrl,
    dueDate: task.dueDate.toISOString(),
    assigneeId: task.assigneeId,
    assignee: task.assignee ?? null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

export function serializeMember(
  member: {
    id: string;
    projectId: string;
    userId: string;
    role: string;
    joinedAt: Date;
    user: UserDTO;
  },
  subTasks: Array<{ assigneeId: string | null; status: string }>
): ProjectMemberDTO {
  const breakdown = emptyStatusBreakdown();
  let taskCount = 0;

  for (const t of subTasks) {
    if (t.assigneeId === member.userId) {
      taskCount += 1;
      const st = t.status as TaskStatus;
      if (st in breakdown) {
        breakdown[st] += 1;
      }
    }
  }

  return {
    id: member.id,
    projectId: member.projectId,
    userId: member.userId,
    role: member.role as MemberRole,
    joinedAt: member.joinedAt.toISOString(),
    user: member.user,
    taskCount,
    statusBreakdown: breakdown,
  };
}

export function serializeProjectSummary(
  project: {
    id: string;
    title: string;
    subtitle: string;
    courseCode: string | null;
    joinCode: string;
    bannerColor: string;
    bannerImage: string | null;
    mainDeadline: Date;
    archived: boolean;
    members: Array<{ role: string; user: UserDTO; userId: string }>;
    subTasks: Array<{
      status: string;
      assigneeId: string | null;
      hasBlocker: boolean;
      dueDate: Date;
    }>;
  },
  currentUserId: string
): ProjectSummaryDTO {
  const myMembership = project.members.find((m) => m.userId === currentUserId);
  const leaderMember = project.members.find((m) => m.role === "LEADER");

  let completedTasks = 0;
  let unassignedCount = 0;
  let blockerCount = 0;
  let earliestPendingDue: Date | null = null;

  for (const t of project.subTasks) {
    if (t.status === "DONE") {
      completedTasks += 1;
    } else {
      if (t.assigneeId === null) unassignedCount += 1;
      if (t.hasBlocker || t.status === "REVIEW_OR_BLOCKED") blockerCount += 1;
      if (!earliestPendingDue || t.dueDate.getTime() < earliestPendingDue.getTime()) {
        earliestPendingDue = t.dueDate;
      }
    }
  }

  return {
    id: project.id,
    title: project.title,
    subtitle: project.subtitle,
    courseCode: project.courseCode,
    joinCode: project.joinCode,
    bannerColor: project.bannerColor,
    bannerImage: project.bannerImage,
    mainDeadline: project.mainDeadline.toISOString(),
    archived: project.archived,
    leader: leaderMember ? leaderMember.user : null,
    myRole: (myMembership?.role ?? "MEMBER") as MemberRole,
    memberCount: project.members.length,
    totalTasks: project.subTasks.length,
    completedTasks,
    unassignedCount,
    blockerCount,
    nearestDeadline: earliestPendingDue
      ? earliestPendingDue.toISOString()
      : project.mainDeadline.toISOString(),
  };
}

export async function getProjectDetailForUser(
  projectId: string,
  userId: string
): Promise<
  | { detail: ProjectDetailDTO; myRole: MemberRole; error?: never }
  | { detail?: never; myRole?: never; error: NextResponse }
> {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: {
        include: { user: { select: USER_SELECT } },
        orderBy: [{ joinedAt: "asc" }],
      },
      subTasks: {
        include: { assignee: { select: USER_SELECT } },
        orderBy: [{ dueDate: "asc" }],
      },
      activities: {
        include: { actor: { select: USER_SELECT } },
        orderBy: [{ createdAt: "desc" }],
        take: 25,
      },
    },
  });

  if (!project) {
    return {
      error: NextResponse.json(
        { error: "Proyek tidak ditemukan." },
        { status: 404 }
      ),
    };
  }

  const myMembership = project.members.find((m) => m.userId === userId);
  if (!myMembership) {
    return {
      error: NextResponse.json(
        { error: "Anda bukan anggota proyek ini." },
        { status: 403 }
      ),
    };
  }

  const sortedMembers = [...project.members].sort((a, b) => {
    if (a.role === b.role) return a.joinedAt.getTime() - b.joinedAt.getTime();
    return a.role === "LEADER" ? -1 : 1;
  });

  const members: ProjectMemberDTO[] = sortedMembers.map((m) =>
    serializeMember(m, project.subTasks)
  );
  const subTasks: SubTaskDTO[] = project.subTasks.map(serializeSubTask);
  const activities: ActivityLogDTO[] = project.activities.map((a) => ({
    id: a.id,
    projectId: a.projectId,
    actorId: a.actorId,
    actor: a.actor ?? null,
    actionType: a.actionType,
    message: a.message,
    createdAt: a.createdAt.toISOString(),
  }));

  const myRole = myMembership.role as MemberRole;

  return {
    myRole,
    detail: {
      id: project.id,
      title: project.title,
      subtitle: project.subtitle,
      courseCode: project.courseCode,
      joinCode: project.joinCode,
      bannerColor: project.bannerColor,
      bannerImage: project.bannerImage,
      mainDeadline: project.mainDeadline.toISOString(),
      archived: project.archived,
      myRole,
      members,
      subTasks,
      activities,
    },
  };
}

export async function requireProjectMembership(
  projectId: string,
  userId: string
): Promise<
  | { membership: { id: string; role: MemberRole }; error?: never }
  | { membership?: never; error: NextResponse }
> {
  const projectExists = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  });

  if (!projectExists) {
    return {
      error: NextResponse.json(
        { error: "Proyek tidak ditemukan." },
        { status: 404 }
      ),
    };
  }

  const member = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
    select: { id: true, role: true },
  });

  if (!member) {
    return {
      error: NextResponse.json(
        { error: "Anda bukan anggota proyek ini." },
        { status: 403 }
      ),
    };
  }

  return { membership: { id: member.id, role: member.role as MemberRole } };
}
