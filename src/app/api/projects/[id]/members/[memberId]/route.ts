import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  handleDatabaseError,
  parseJsonBody,
  requireAuth,
  requireProjectMembership,
  serializeMember,
  USER_SELECT,
} from "@/app/api/_lib/helpers";

const updateRoleSchema = z.object({
  role: z.enum(["LEADER", "MEMBER"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; memberId: string }> }
) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const currentUser = auth.user;

    const { id: projectId, memberId } = await context.params;
    const membershipCheck = await requireProjectMembership(
      projectId,
      currentUser.id
    );
    if (membershipCheck.error) return membershipCheck.error;

    if (membershipCheck.membership.role !== "LEADER") {
      return NextResponse.json(
        {
          error:
            "Hanya Ketua/Admin proyek yang dapat mengubah peran anggota.",
        },
        { status: 403 }
      );
    }

    const parsed = await parseJsonBody(request, updateRoleSchema);
    if (parsed.error) return parsed.error;

    const target = await prisma.projectMember.findUnique({
      where: { id: memberId },
      include: { user: { select: USER_SELECT } },
    });

    if (!target || target.projectId !== projectId) {
      return NextResponse.json(
        { error: "Anggota tidak ditemukan di proyek ini." },
        { status: 404 }
      );
    }

    const nextRole = parsed.data.role;
    if (target.role === "LEADER" && nextRole === "MEMBER") {
      const leaderCount = await prisma.projectMember.count({
        where: { projectId, role: "LEADER" },
      });
      if (leaderCount <= 1) {
        return NextResponse.json(
          { error: "Tidak dapat menurunkan satu-satunya Ketua proyek." },
          { status: 400 }
        );
      }
    }

    const roleLabel = nextRole === "LEADER" ? "Ketua / Admin" : "Anggota";
    const [updatedMember] = await prisma.$transaction([
      prisma.projectMember.update({
        where: { id: memberId },
        data: { role: nextRole },
        include: { user: { select: USER_SELECT } },
      }),
      prisma.activityLog.create({
        data: {
          projectId,
          actorId: currentUser.id,
          actionType: "ROLE_CHANGED",
          message: `${currentUser.name} mengubah peran ${target.user.name} menjadi ${roleLabel}`,
        },
      }),
    ]);

    const projectTasks = await prisma.subTask.findMany({
      where: { projectId, assigneeId: target.userId },
      select: { assigneeId: true, status: true },
    });

    return NextResponse.json({
      member: serializeMember(updatedMember, projectTasks),
    });
  } catch (err) {
    return handleDatabaseError(err, "Gagal mengubah peran anggota.");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; memberId: string }> }
) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const currentUser = auth.user;

    const { id: projectId, memberId } = await context.params;
    const membershipCheck = await requireProjectMembership(
      projectId,
      currentUser.id
    );
    if (membershipCheck.error) return membershipCheck.error;

    if (membershipCheck.membership.role !== "LEADER") {
      return NextResponse.json(
        {
          error: "Hanya Ketua/Admin proyek yang dapat mengeluarkan anggota.",
        },
        { status: 403 }
      );
    }

    const target = await prisma.projectMember.findUnique({
      where: { id: memberId },
      include: { user: { select: USER_SELECT } },
    });

    if (!target || target.projectId !== projectId) {
      return NextResponse.json(
        { error: "Anggota tidak ditemukan di proyek ini." },
        { status: 404 }
      );
    }

    if (target.role === "LEADER") {
      const leaderCount = await prisma.projectMember.count({
        where: { projectId, role: "LEADER" },
      });
      if (leaderCount <= 1) {
        return NextResponse.json(
          { error: "Tidak dapat mengeluarkan satu-satunya Ketua proyek." },
          { status: 400 }
        );
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const unassigned = await tx.subTask.updateMany({
        where: {
          projectId,
          assigneeId: target.userId,
        },
        data: {
          assigneeId: null,
        },
      });

      await tx.projectMember.delete({
        where: { id: memberId },
      });

      await tx.activityLog.create({
        data: {
          projectId,
          actorId: currentUser.id,
          actionType: "MEMBER_REMOVED",
          message: `${currentUser.name} mengeluarkan ${target.user.name} dari proyek (${unassigned.count} sub-tugas menjadi Belum Ada PIC)`,
        },
      });

      return { unassignedCount: unassigned.count };
    });

    return NextResponse.json({
      removedUserName: target.user.name,
      unassignedCount: result.unassignedCount,
    });
  } catch (err) {
    return handleDatabaseError(err, "Gagal mengeluarkan anggota proyek.");
  }
}
