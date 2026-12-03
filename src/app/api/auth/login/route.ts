import { NextResponse } from "next/server";
import { z } from "zod";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseJsonBody, handleDatabaseError } from "@/app/api/_lib/helpers";

const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, loginSchema);
  if (parsed.error) return parsed.error;

  try {
    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(
      parsed.data.password,
      user.passwordHash
    );
    if (!valid) {
      return NextResponse.json(
        { error: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    await setSessionCookie(user.id);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        nim: user.nim,
        avatarColor: user.avatarColor,
        initials: user.initials,
      },
    });
  } catch (err) {
    return handleDatabaseError(err, "Terjadi kesalahan saat masuk ke akun.");
  }
}
