import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  deriveInitials,
  handleDatabaseError,
  parseJsonBody,
  pickClassroomColor,
  USER_SELECT,
} from "@/app/api/_lib/helpers";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama lengkap minimal 2 karakter."),
  email: z.string().trim().email("Format email tidak valid."),
  nim: z.string().trim().optional().nullable(),
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
});

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, registerSchema);
  if (parsed.error) return parsed.error;

  try {
    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Email sudah terdaftar." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const name = parsed.data.name;
    const nim = parsed.data.nim?.trim() || null;

    const user = await prisma.user.create({
      data: {
        name,
        email,
        nim,
        passwordHash,
        initials: deriveInitials(name),
        avatarColor: pickClassroomColor(email),
      },
      select: USER_SELECT,
    });

    await setSessionCookie(user.id);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return handleDatabaseError(err, "Gagal mendaftarkan akun.");
  }
}
