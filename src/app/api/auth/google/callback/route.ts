import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  deriveInitials,
  deriveNameFromEmail,
  getRequestOrigin,
  pickClassroomColor,
} from "@/app/api/_lib/helpers";
import { GOOGLE_OAUTH_STATE_COOKIE } from "@/app/api/auth/google/start/route";

export async function GET(request: Request) {
  const origin = getRequestOrigin(request);
  const { searchParams } = new URL(request.url);

  const oauthError = searchParams.get("error");
  if (oauthError) {
    return NextResponse.redirect(`${origin}/login?error=google_cancelled`);
  }

  const code = searchParams.get("code");
  const state = searchParams.get("state");

  const cookieStore = await cookies();
  const savedState = cookieStore.get(GOOGLE_OAUTH_STATE_COOKIE)?.value;
  cookieStore.delete(GOOGLE_OAUTH_STATE_COOKIE);

  if (!code || !state || !savedState) {
    return NextResponse.redirect(`${origin}/login?error=google_state_invalid`);
  }

  const stateBuf = Buffer.from(state, "utf8");
  const savedBuf = Buffer.from(savedState, "utf8");
  if (
    stateBuf.length !== savedBuf.length ||
    !crypto.timingSafeEqual(stateBuf, savedBuf)
  ) {
    return NextResponse.redirect(`${origin}/login?error=google_state_invalid`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/login?error=google_not_configured`);
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      console.error("[GOOGLE_OAUTH_TOKEN_ERROR]", tokenRes.status);
      return NextResponse.redirect(`${origin}/login?error=google_failed`);
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${origin}/login?error=google_failed`);
    }

    const userInfoRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      }
    );

    if (!userInfoRes.ok) {
      console.error("[GOOGLE_OAUTH_USERINFO_ERROR]", userInfoRes.status);
      return NextResponse.redirect(`${origin}/login?error=google_failed`);
    }

    const userInfo = (await userInfoRes.json()) as {
      email?: string;
      name?: string;
    };

    const rawEmail = userInfo.email?.trim().toLowerCase();
    if (!rawEmail) {
      return NextResponse.redirect(`${origin}/login?error=google_failed`);
    }

    const displayName =
      userInfo.name?.trim() || deriveNameFromEmail(rawEmail);

    try {
      const passwordHash = await hashPassword(crypto.randomUUID());
      const user = await prisma.user.upsert({
        where: { email: rawEmail },
        create: {
          name: displayName,
          email: rawEmail,
          nim: null,
          passwordHash,
          initials: deriveInitials(displayName),
          avatarColor: pickClassroomColor(rawEmail),
        },
        update: {},
        select: { id: true },
      });

      await setSessionCookie(user.id);
      return NextResponse.redirect(`${origin}/`);
    } catch (dbErr) {
      console.error("[GOOGLE_OAUTH_DB_ERROR]", dbErr);
      return NextResponse.redirect(`${origin}/login?error=google_db_error`);
    }
  } catch (err) {
    console.error("[GOOGLE_OAUTH_ERROR]", err);
    return NextResponse.redirect(`${origin}/login?error=google_failed`);
  }
}
