import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  deriveInitials,
  deriveNameFromEmail,
  handleDatabaseError,
  parseJsonBody,
  pickClassroomColor,
  requireAuth,
  requireProjectMembership,
  serializeMember,
  USER_SELECT,
} from "@/app/api/_lib/helpers";

const addMemberSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "NIM atau email mahasiswa wajib diisi."),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const currentUser = auth.user;

    const { id: projectId } = await context.params;
    const membershipCheck = await requireProjectMembership(
      projectId,
      currentUser.id
    );
    if (membershipCheck.error) return membershipCheck.error;

    if (membershipCheck.membership.role !== "LEADER") {
      return NextResponse.json(
        { error: "Hanya Ketua/Admin proyek yang dapat menambah anggota." },
        { status: 403 }
      );
    }

    const parsed = await parseJsonBody(request, addMemberSchema);
    if (parsed.error) return parsed.error;

    const identifier = parsed.data.identifier.trim();
    const lower = identifier.toLowerCase();

    const allUsers = await prisma.user.findMany({
      select: USER_SELECT,
    });

    let targetUser = allUsers.find(
      (u) =>
        u.email.toLowerCase() === lower ||
        (u.nim ? u.nim.toLowerCase() === lower : false)
    );

    if (!targetUser) {
      if (identifier.includes("@")) {
        const emailCheck = z.string().email().safeParse(lower);
        if (!emailCheck.success) {
          return NextResponse.json(
            { error: "Format email mahasiswa tidak valid." },
            { status: 400 }
          );
        }
        const name = deriveNameFromEmail(lower);
        const passwordHash = await hashPassword("password123");
        targetUser = await prisma.user.create({
          data: {
            name,
            email: lower,
            nim: null,
            passwordHash,
            initials: deriveInitials(name),
            avatarColor: pickClassroomColor(lower),
          },
          select: USER_SELECT,
        });
      } else {
        return NextResponse.json(
          { error: "Mahasiswa dengan NIM/email tersebut belum terdaftar." },
          { status: 404 }
        );
      }
    }

    const alreadyMember = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: targetUser.id,
        },
      },
      select: { id: true },
    });

    if (alreadyMember) {
      return NextResponse.json(
        { error: "Anggota sudah tergabung di proyek ini." },
        { status: 409 }
      );
    }

    const [createdMember] = await prisma.$transaction([
      prisma.projectMember.create({
        data: {
          projectId,
          userId: targetUser.id,
          role: "MEMBER",
        },
        include: {
          user: { select: USER_SELECT },
        },
      }),
      prisma.activityLog.create({
        data: {
          projectId,
          actorId: currentUser.id,
          actionType: "MEMBER_ADDED",
          message: `${currentUser.name} menambahkan ${targetUser.name} ke proyek`,
        },
      }),
    ]);

    const projectTasks = await prisma.subTask.findMany({
      where: { projectId, assigneeId: targetUser.id },
      select: { assigneeId: true, status: true },
    });

    return NextResponse.json(
      { member: serializeMember(createdMember, projectTasks) },
      { status: 201 }
    );
  } catch (err) {
    return handleDatabaseError(err, "Gagal menambahkan anggota proyek.");
  }
}
