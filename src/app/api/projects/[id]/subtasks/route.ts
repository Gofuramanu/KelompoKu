import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  handleDatabaseError,
  parseJsonBody,
  requireAuth,
  requireProjectMembership,
  serializeSubTask,
  USER_SELECT,
} from "@/app/api/_lib/helpers";

const createSubTaskSchema = z.object({
  title: z.string().trim().min(2, "Nama sub-tugas minimal 2 karakter."),
  assigneeId: z.string().trim().nullable().optional(),
  dueDate: z
    .string()
    .trim()
    .refine(
      (val) => !Number.isNaN(new Date(val).getTime()),
      "Format tenggat waktu tidak valid."
    ),
  docUrl: z.string().trim().nullable().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const user = auth.user;

    const { id: projectId } = await context.params;
    const membershipCheck = await requireProjectMembership(projectId, user.id);
    if (membershipCheck.error) return membershipCheck.error;

    const parsed = await parseJsonBody(request, createSubTaskSchema);
    if (parsed.error) return parsed.error;

    const { title, dueDate, docUrl } = parsed.data;
    const assigneeId = parsed.data.assigneeId || null;

    let assigneeName = "Belum Ada PIC";
    if (assigneeId) {
      const member = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId, userId: assigneeId } },
        include: { user: { select: { name: true } } },
      });
      if (!member) {
        return NextResponse.json(
          { error: "PIC yang dipilih bukan anggota proyek ini." },
          { status: 400 }
        );
      }
      assigneeName = member.user.name;
    }

    const normalizedDocUrl = docUrl && docUrl.length > 0 ? docUrl : null;

    const [created] = await prisma.$transaction([
      prisma.subTask.create({
        data: {
          projectId,
          title,
          status: "TODO",
          hasBlocker: false,
          dueDate: new Date(dueDate),
          assigneeId,
          docUrl: normalizedDocUrl,
        },
        include: {
          assignee: { select: USER_SELECT },
        },
      }),
      prisma.activityLog.create({
        data: {
          projectId,
          actorId: user.id,
          actionType: "TASK_CREATED",
          message: `${user.name} menambahkan sub-tugas "${title}" (${assigneeId ? `PIC: ${assigneeName}` : "Belum Ada PIC"})`,
        },
      }),
    ]);

    return NextResponse.json(
      { subTask: serializeSubTask(created) },
      { status: 201 }
    );
  } catch (err) {
    return handleDatabaseError(err, "Gagal menambahkan sub-tugas.");
  }
}
