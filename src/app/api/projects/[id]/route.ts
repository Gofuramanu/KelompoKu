import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getProjectDetailForUser,
  handleDatabaseError,
  parseJsonBody,
  requireAuth,
  requireProjectMembership,
} from "@/app/api/_lib/helpers";

const updateProjectSchema = z.object({
  title: z.string().trim().min(2, "Judul proyek minimal 2 karakter.").optional(),
  subtitle: z
    .string()
    .trim()
    .min(2, "Subjudul proyek minimal 2 karakter.")
    .optional(),
  courseCode: z.string().trim().nullable().optional(),
  mainDeadline: z
    .string()
    .trim()
    .refine(
      (val) => !Number.isNaN(new Date(val).getTime()),
      "Format deadline utama tidak valid."
    )
    .optional(),
  bannerColor: z.string().trim().optional(),
  bannerImage: z.string().trim().nullable().optional(),
  archived: z.boolean().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    const { id } = await context.params;
    const result = await getProjectDetailForUser(id, auth.user.id);
    if (result.error) return result.error;

    return NextResponse.json({ project: result.detail });
  } catch (err) {
    return handleDatabaseError(err, "Gagal memuat detail proyek.");
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
    const user = auth.user;

    const { id } = await context.params;
    const membershipCheck = await requireProjectMembership(id, user.id);
    if (membershipCheck.error) return membershipCheck.error;

    if (membershipCheck.membership.role !== "LEADER") {
      return NextResponse.json(
        { error: "Hanya Ketua/Admin proyek yang dapat mengubah setelan." },
        { status: 403 }
      );
    }

    const parsed = await parseJsonBody(request, updateProjectSchema);
    if (parsed.error) return parsed.error;

    const existing = await prisma.project.findUnique({
      where: { id },
      select: { title: true, archived: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Proyek tidak ditemukan." },
        { status: 404 }
      );
    }

    const data = parsed.data;
    const updateData: {
      title?: string;
      subtitle?: string;
      courseCode?: string | null;
      mainDeadline?: Date;
      bannerColor?: string;
      bannerImage?: string | null;
      archived?: boolean;
    } = {};

    if (data.title !== undefined) updateData.title = data.title;
    if (data.subtitle !== undefined) updateData.subtitle = data.subtitle;
    if (data.courseCode !== undefined) {
      updateData.courseCode = data.courseCode ? data.courseCode : null;
    }
    if (data.mainDeadline !== undefined) {
      updateData.mainDeadline = new Date(data.mainDeadline);
    }
    if (data.bannerColor !== undefined) updateData.bannerColor = data.bannerColor;
    if (data.bannerImage !== undefined) updateData.bannerImage = data.bannerImage;
    if (data.archived !== undefined) updateData.archived = data.archived;

    const archiveChanged =
      data.archived !== undefined && data.archived !== existing.archived;
    const actionType = archiveChanged ? "PROJECT_ARCHIVED" : "PROJECT_UPDATED";
    const newTitle = data.title ?? existing.title;
    const message = archiveChanged
      ? data.archived
        ? `${user.name} mengarsipkan proyek "${newTitle}"`
        : `${user.name} mengaktifkan kembali proyek "${newTitle}"`
      : `${user.name} memperbarui setelan proyek "${newTitle}"`;

    await prisma.$transaction([
      prisma.project.update({
        where: { id },
        data: updateData,
      }),
      prisma.activityLog.create({
        data: {
          projectId: id,
          actorId: user.id,
          actionType,
          message,
        },
      }),
    ]);

    const detailResult = await getProjectDetailForUser(id, user.id);
    if (detailResult.error) return detailResult.error;

    return NextResponse.json({ project: detailResult.detail });
  } catch (err) {
    return handleDatabaseError(err, "Gagal memperbarui setelan proyek.");
  }
}
