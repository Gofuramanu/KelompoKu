import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function cleanDatabaseUrlInput(raw?: string): string | undefined {
  if (!raw?.trim()) return undefined;
  let cleaned = raw.trim();

  // Repeatedly strip outer quotes and accidental env/CLI prefixes (DATABASE_URL=, psql )
  for (let i = 0; i < 4; i++) {
    const prev = cleaned;
    cleaned = cleaned
      .replace(/^['"]+|['"]+$/g, "")
      .trim()
      .replace(/^DATABASE_URL\s*=\s*/i, "")
      .replace(/^psql\s+/i, "")
      .trim()
      .replace(/^['"]+|['"]+$/g, "")
      .trim();
    if (cleaned === prev) break;
  }

  return cleaned || undefined;
}

export function normalizeDatabaseUrl(raw?: string): string | undefined {
  const cleaned = cleanDatabaseUrlInput(raw);
  if (!cleaned) return undefined;

  try {
    const url = new URL(cleaned);
    url.searchParams.delete("channel_binding");

    if (
      url.hostname.includes("-pooler.") &&
      !url.searchParams.has("pgbouncer")
    ) {
      url.searchParams.set("pgbouncer", "true");
    }

    if (
      url.hostname.endsWith(".neon.tech") &&
      !url.searchParams.has("sslmode")
    ) {
      url.searchParams.set("sslmode", "require");
    }

    if (!url.searchParams.has("connect_timeout")) {
      url.searchParams.set("connect_timeout", "15");
    }

    return url.toString();
  } catch {
    return cleaned;
  }
}

export function getDatabaseDiagnostics(raw = process.env.DATABASE_URL): {
  configured: boolean;
  isExamplePlaceholder: boolean;
  host: string | null;
  protocolValid: boolean;
} {
  const configured = Boolean(raw?.trim());
  const cleaned = cleanDatabaseUrlInput(raw);
  if (!cleaned) {
    return {
      configured,
      isExamplePlaceholder: false,
      host: null,
      protocolValid: false,
    };
  }

  const protocolValid = /^postgres(ql)?:\/\//i.test(cleaned);
  let host: string | null = null;
  try {
    const parsed = new URL(cleaned);
    host = parsed.hostname || null;
  } catch {
    host = null;
  }

  const isExamplePlaceholder = Boolean(
    host && (host.includes("ep-cool-rain-123456") || host.includes("example"))
  );

  return {
    configured,
    isExamplePlaceholder,
    host,
    protocolValid,
  };
}

const normalizedUrl = normalizeDatabaseUrl(process.env.DATABASE_URL);

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    datasources: normalizedUrl ? { db: { url: normalizedUrl } } : undefined,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
