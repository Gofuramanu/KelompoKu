import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getDatabaseErrorMessage, USER_SELECT } from "@/app/api/_lib/helpers";

const DEMO_EMAILS = [
  "raka.240511@student.uny.ac.id",
  "dina.240511@student.uny.ac.id",
  "budi.240511@student.uny.ac.id",
  "siti.240511@student.uny.ac.id",
  "andi.240511@student.uny.ac.id",
];

export async function GET() {
  const googleOAuthEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );

  try {
    const user = await getCurrentUser();

    const demoRows = await prisma.user.findMany({
      where: { email: { in: DEMO_EMAILS } },
      select: USER_SELECT,
    });

    const orderMap = new Map(DEMO_EMAILS.map((e, idx) => [e, idx]));
    const demoAccounts = [...demoRows].sort(
      (a, b) => (orderMap.get(a.email) ?? 99) - (orderMap.get(b.email) ?? 99)
    );

    return NextResponse.json({
      user,
      demoAccounts,
      googleOAuthEnabled,
      dbError: null,
    });
  } catch (err) {
    console.error("[AUTH_ME_ERROR]", err);
    const dbError = getDatabaseErrorMessage(
      err,
      "Gagal terhubung ke database."
    );
    return NextResponse.json(
      {
        user: null,
        demoAccounts: [],
        googleOAuthEnabled,
        dbError,
      },
      { status: 200 }
    );
  }
}
