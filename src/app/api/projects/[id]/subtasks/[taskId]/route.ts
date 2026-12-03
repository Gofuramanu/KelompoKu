import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { STATUS_CONFIG } from "@/lib/status";
import {
  handleDatabaseError,
  parseJsonBody,
  requireAuth,
  requireProjectMembership,
  serializeSubTask,
  USER_SELECT,
} from "@/app/api/_lib/helpers";
import type { TaskStatus } from "@/types/domain";

const updateSubTaskSchema = z.object({
  title: z.string().trim().min(2, "Nama sub-tugas minimal 2 karakter.").optional(),
  status: z
    .enum(["TODO", "IN_PROGRESS", "REVIEW_OR_BLOCKED", "DONE"])
    .optional(),
  hasBlocker: z.boolean().optional(),
  blockerNote: z.string().trim().nullable().optional(),
  docUrl: z.string().trim().nullable().optional(),
  dueDate: z
    .string()
    .trim()
    .refine(
      (val) => !Number.isNaN(new Date(val).getTime()),
      "Format tenggat waktu tidak valid."
    )
    .optional(),
  assigneeId: z.string().trim().nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; taskId: string }> }
) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const user = auth.user;

    const { id: projectId, taskId } = await context.params;
    const membershipCheck = await requireProjectMembership(projectId, user.id);
    if (membershipCheck.error) return membershipCheck.error;

    const existing = await prisma.subTask.findUnique({
      where: { id: taskId },
      include: { assignee: { select: USER_SELECT } },
    });

    if (!existing || existing.projectId !== projectId) {
      return NextResponse.json(
        { error: "Sub-tugas tidak ditemukan." },
        { status: 404 }
      );
    }

    const parsed = await parseJsonBody(request, updateSubTaskSchema);
    if (parsed.error) return parsed.error;

    const data = parsed.data;
    const updateData: {
      title?: string;
      status?: string;
      hasBlocker?: boolean;
      blockerNote?: string | null;
      docUrl?: string | null;
      dueDate?: Date;
      assigneeId?: string | null;
    } = {};

    if (data.title !== undefined) updateData.title = data.title;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.hasBlocker !== undefined) updateData.hasBlocker = data.hasBlocker;
    if (data.blockerNote !== undefined) {
      updateData.blockerNote =
        data.blockerNote && data.blockerNote.length > 0
          ? data.blockerNote
          : null;
    }
    if (data.docUrl !== undefined) {
      updateData.docUrl =
        data.docUrl && data.docUrl.length > 0 ? data.docUrl : null;
    }
    if (data.dueDate !== undefined) {
      updateData.dueDate = new Date(data.dueDate);
    }

    let newAssigneeName: string | null = existing.assignee?.name ?? null;
    if (data.assigneeId !== undefined) {
      const normalizedAssignee = data.assigneeId || null;
      if (normalizedAssignee) {
        const targetMember = await prisma.projectMember.findUnique({
          where: {
            projectId_userId: { projectId, userId: normalizedAssignee },
          },
          include: { user: { select: { name: true } } },
        });
        if (!targetMember) {
          return NextResponse.json(
            { error: "PIC yang dipilih bukan anggota proyek ini." },
            { status: 400 }
          );
        }
        newAssigneeName = targetMember.user.name;
      } else {
        newAssigneeName = null;
      }
      updateData.assigneeId = normalizedAssignee;
    }

    const nextTitle = data.title ?? existing.title;
    const nextStatus = (data.status ?? existing.status) as TaskStatus;
    const nextHasBlocker = data.hasBlocker ?? existing.hasBlocker;
    const nextBlockerNote =
      updateData.blockerNote !== undefined
        ? updateData.blockerNote
        : existing.blockerNote;

    let actionType = "TASK_UPDATED";
    let message = `${user.name} memperbarui sub-tugas "${nextTitle}"`;

    if (
      nextHasBlocker &&
      (!existing.hasBlocker || nextBlockerNote !== existing.blockerNote)
    ) {
      actionType = "BLOCKER_REPORTED";
      message = `${user.name} melaporkan kendala pada "${nextTitle}"${
        nextBlockerNote ? `: ${nextBlockerNote}` : ""
      }`;
    } else if (data.status !== undefined && data.status !== existing.status) {
      const statusLabel = STATUS_CONFIG[nextStatus]?.label ?? nextStatus;
      actionType = nextStatus === "DONE" ? "TASK_COMPLETED" : "STATUS_CHANGED";
      message =
        nextStatus === "DONE"
          ? `${user.name} menandai "${nextTitle}" sebagai Selesai Final`
          : `${user.name} mengubah status "${nextTitle}" menjadi ${statusLabel}`;
    } else if (
      updateData.assigneeId !== undefined &&
      updateData.assigneeId !== existing.assigneeId
    ) {
      actionType = "PIC_ASSIGNED";
      message = newAssigneeName
        ? `${user.name} menugaskan "${nextTitle}" kepada ${newAssigneeName}`
        : `${user.name} melepas PIC dari "${nextTitle}" (Belum Ada PIC)`;
    }

    const [updated] = await prisma.$transaction([
      prisma.subTask.update({
        where: { id: taskId },
        data: updateData,
        include: { assignee: { select: USER_SELECT } },
      }),
      prisma.activityLog.create({
        data: {
          projectId,
          actorId: user.id,
          actionType,
          message,
        },
      }),
    ]);

    return NextResponse.json({ subTask: serializeSubTask(updated) });
  } catch (err) {
    return handleDatabaseError(err, "Gagal memperbarui sub-tugas.");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; taskId: string }> }
) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const user = auth.user;

    const { id: projectId, taskId } = await context.params;
    const membershipCheck = await requireProjectMembership(projectId, user.id);
    if (membershipCheck.error) return membershipCheck.error;

    const existing = await prisma.subTask.findUnique({
      where: { id: taskId },
      select: { id: true, projectId: true, title: true },
    });

    if (!existing || existing.projectId !== projectId) {
      return NextResponse.json(
        { error: "Sub-tugas tidak ditemukan." },
        { status: 404 }
      );
    }

    await prisma.$transaction([
      prisma.subTask.delete({
        where: { id: taskId },
      }),
      prisma.activityLog.create({
        data: {
          projectId,
          actorId: user.id,
          actionType: "TASK_DELETED",
          message: `${user.name} menghapus sub-tugas "${existing.title}"`,
        },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleDatabaseError(err, "Gagal menghapus sub-tugas.");
  }
}
