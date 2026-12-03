import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  handleDatabaseError,
  requireAuth,
  USER_SELECT,
} from "@/app/api/_lib/helpers";

export async function GET(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim().toLowerCase();

    const allUsers = await prisma.user.findMany({
      select: USER_SELECT,
      orderBy: [{ name: "asc" }],
    });

    const filtered = q
      ? allUsers.filter(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            (u.nim ? u.nim.toLowerCase().includes(q) : false)
        )
      : allUsers;

    return NextResponse.json({ users: filtered.slice(0, 20) });
  } catch (err) {
    return handleDatabaseError(err, "Gagal memuat daftar mahasiswa.");
  }
}
