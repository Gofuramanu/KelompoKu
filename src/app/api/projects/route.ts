import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  parseJsonBody,
  requireAuth,
  serializeProjectSummary,
  USER_SELECT,
} from "@/app/api/_lib/helpers";
import type { TaskStatus, UrgentTaskItemDTO } from "@/types/domain";

const createProjectSchema = z.object({
  title: z.string().trim().min(2, "Judul proyek minimal 2 karakter."),
  subtitle: z.string().trim().min(2, "Subjudul proyek minimal 2 karakter."),
  courseCode: z.string().trim().optional().nullable(),
  mainDeadline: z
    .string()
    .trim()
    .refine(
      (val) => !Number.isNaN(new Date(val).getTime()),
      "Format deadline utama tidak valid."
    ),
  bannerColor: z.string().trim().optional(),
});

const JOIN_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

async function generateUniqueJoinCode(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    let suffix = "";
    for (let i = 0; i < 4; i++) {
      suffix += JOIN_CHARS[crypto.randomInt(0, JOIN_CHARS.length)];
    }
    const candidate = `PRJ-${suffix}`;
    const exists = await prisma.project.findUnique({
      where: { joinCode: candidate },
      select: { id: true },
    });
    if (!exists) return candidate;
  }
  return `PRJ-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
}

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const userId = auth.user.id;

  const projectsRaw = await prisma.project.findMany({
    where: {
      members: {
        some: { userId },
      },
    },
    include: {
      members: {
        include: { user: { select: USER_SELECT } },
      },
      subTasks: {
        include: { assignee: { select: USER_SELECT } },
        orderBy: [{ dueDate: "asc" }],
      },
    },
    orderBy: [{ archived: "asc" }, { mainDeadline: "asc" }],
  });

  const projects = projectsRaw.map((p) => serializeProjectSummary(p, userId));

  const cutoff48h = Date.now() + 48 * 60 * 60 * 1000;
  const urgentTasks: Array<UrgentTaskItemDTO & { _dueTs: number }> = [];
  const myTasks: Array<UrgentTaskItemDTO & { _dueTs: number }> = [];

  for (const project of projectsRaw) {
    if (project.archived) continue;

    for (const task of project.subTasks) {
      const dueTs = task.dueDate.getTime();
      const item: UrgentTaskItemDTO & { _dueTs: number } = {
        id: task.id,
        title: task.title,
        status: task.status as TaskStatus,
        hasBlocker: task.hasBlocker,
        blockerNote: task.blockerNote,
        dueDate: task.dueDate.toISOString(),
        projectId: project.id,
        projectTitle: project.title,
        assignee: task.assignee ?? null,
        _dueTs: dueTs,
      };

      const isUrgent =
        task.status !== "DONE" &&
        (task.assigneeId === null ||
          task.hasBlocker ||
          task.status === "REVIEW_OR_BLOCKED" ||
          dueTs <= cutoff48h);

      if (isUrgent) {
        urgentTasks.push(item);
      }

      if (task.assigneeId === userId) {
        myTasks.push(item);
      }
    }
  }

  urgentTasks.sort((a, b) => a._dueTs - b._dueTs);
  myTasks.sort((a, b) => a._dueTs - b._dueTs);

  return NextResponse.json({
    projects,
    urgentTasks: urgentTasks.map(({ _dueTs: _, ...rest }) => rest),
    myTasks: myTasks.map(({ _dueTs: _, ...rest }) => rest),
  });
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const user = auth.user;

  const parsed = await parseJsonBody(request, createProjectSchema);
  if (parsed.error) return parsed.error;

  const { title, subtitle, courseCode, mainDeadline, bannerColor } = parsed.data;
  const joinCode = await generateUniqueJoinCode();

  const created = await prisma.project.create({
    data: {
      title,
      subtitle,
      courseCode: courseCode?.trim() || null,
      joinCode,
      bannerColor: bannerColor?.trim() || "#1967D2",
      mainDeadline: new Date(mainDeadline),
      members: {
        create: {
          userId: user.id,
          role: "LEADER",
        },
      },
      activities: {
        create: {
          actorId: user.id,
          actionType: "PROJECT_CREATED",
          message: `${user.name} membuat proyek "${title}"`,
        },
      },
    },
    include: {
      members: {
        include: { user: { select: USER_SELECT } },
      },
      subTasks: {
        include: { assignee: { select: USER_SELECT } },
      },
    },
  });

  return NextResponse.json(
    { project: serializeProjectSummary(created, user.id) },
    { status: 201 }
  );
}
