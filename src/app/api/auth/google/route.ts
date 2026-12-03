import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  deriveInitials,
  deriveNameFromEmail,
  handleDatabaseError,
  parseJsonBody,
  pickClassroomColor,
  USER_SELECT,
} from "@/app/api/_lib/helpers";

const googleSchema = z.object({
  email: z.string().trim().email("Format email Google tidak valid."),
  name: z.string().trim().optional(),
});

const CANONICAL_DEMO_USERS: Record<
  string,
  { name: string; nim: string; avatarColor: string; initials: string }
> = {
  "raka.240511@student.uny.ac.id": {
    name: "Raka Pratama",
    nim: "24051130088",
    avatarColor: "#1A73E8",
    initials: "R",
  },
  "dina.240511@student.uny.ac.id": {
    name: "Dina Maharani",
    nim: "24051130093",
    avatarColor: "#1E8E3E",
    initials: "D",
  },
  "budi.240511@student.uny.ac.id": {
    name: "Budi Santoso",
    nim: "24051130097",
    avatarColor: "#E37400",
    initials: "B",
  },
  "siti.240511@student.uny.ac.id": {
    name: "Siti Rahmawati",
    nim: "24051130103",
    avatarColor: "#007B83",
    initials: "S",
  },
  "andi.240511@student.uny.ac.id": {
    name: "Andi Wijaya",
    nim: "24051130110",
    avatarColor: "#8E24AA",
    initials: "A",
  },
};

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, googleSchema);
  if (parsed.error) return parsed.error;

  try {
    const email = parsed.data.email.toLowerCase();

    let user = await prisma.user.findUnique({
      where: { email },
      select: USER_SELECT,
    });

    if (!user) {
      const canonical = CANONICAL_DEMO_USERS[email];
      if (!canonical && !email.endsWith("@student.uny.ac.id")) {
        return NextResponse.json(
          {
            error:
              "Gunakan akun Google kampus (@student.uny.ac.id) atau akun demo yang tersedia.",
          },
          { status: 403 }
        );
      }

      const passwordHash = await hashPassword("password123");
      const displayName =
        canonical?.name || parsed.data.name || deriveNameFromEmail(email);

      user = await prisma.user.create({
        data: {
          name: displayName,
          email,
          nim: canonical?.nim ?? null,
          passwordHash,
          initials: canonical?.initials ?? deriveInitials(displayName),
          avatarColor: canonical?.avatarColor ?? pickClassroomColor(email),
        },
        select: USER_SELECT,
      });
    }

    await setSessionCookie(user.id);

    return NextResponse.json({ user });
  } catch (err) {
    return handleDatabaseError(err, "Gagal masuk dengan akun Google.");
  }
}
