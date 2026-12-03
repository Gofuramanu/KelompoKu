import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  handleDatabaseError,
  parseJsonBody,
  requireAuth,
} from "@/app/api/_lib/helpers";

const joinSchema = z.object({
  joinCode: z.string().trim().min(1, "Kode undangan proyek wajib diisi."),
});

export async function POST(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const user = auth.user;

    const parsed = await parseJsonBody(request, joinSchema);
    if (parsed.error) return parsed.error;

    const code = parsed.data.joinCode.trim().toUpperCase();
    const project = await prisma.project.findUnique({
      where: { joinCode: code },
      select: { id: true, title: true },
    });

    if (!project) {
      return NextResponse.json(
        { error: "Kode proyek tidak ditemukan." },
        { status: 404 }
      );
    }

    const existingMember = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: project.id,
          userId: user.id,
        },
      },
      select: { id: true },
    });

    if (!existingMember) {
      await prisma.$transaction([
        prisma.projectMember.create({
          data: {
            projectId: project.id,
            userId: user.id,
            role: "MEMBER",
          },
        }),
        prisma.activityLog.create({
          data: {
            projectId: project.id,
            actorId: user.id,
            actionType: "MEMBER_ADDED",
            message: `${user.name} bergabung ke proyek menggunakan kode ${code}`,
          },
        }),
      ]);
    }

    return NextResponse.json({
      projectId: project.id,
      projectTitle: project.title,
    });
  } catch (err) {
    return handleDatabaseError(err, "Gagal bergabung ke proyek.");
  }
}
