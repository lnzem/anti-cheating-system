import { PrismaClient } from "@prisma/client";
import path from "path";
import fs from "fs";

function configureDatabaseUrl(): void {
  const currentUrl = process.env.DATABASE_URL;

  // If using an external hosted database (Postgres, Neon, Supabase, Turso, etc.)
  if (currentUrl && !currentUrl.startsWith("file:")) {
    return;
  }

  // On Vercel / AWS Lambda serverless runtime, filesystem outside /tmp is read-only
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const tmpDbPath = "/tmp/dev.db";

    if (!fs.existsSync(tmpDbPath)) {
      // Try to find and copy the bundled seed database
      const candidatePaths = [
        path.join(process.cwd(), "prisma", "dev.db"),
        path.join(process.cwd(), "dev.db"),
        path.resolve("prisma", "dev.db"),
        path.join(__dirname, "..", "..", "prisma", "dev.db"),
        path.join(__dirname, "..", "prisma", "dev.db"),
        path.join(__dirname, "dev.db"),
      ];

      let copied = false;
      for (const src of candidatePaths) {
        if (fs.existsSync(src)) {
          try {
            fs.copyFileSync(src, tmpDbPath);
            copied = true;
            console.log(`[Prisma] Copied database from ${src} to ${tmpDbPath}`);
            break;
          } catch (err) {
            console.error(`[Prisma] Failed to copy from ${src}:`, err);
          }
        }
      }

      if (!copied) {
        console.warn(
          "[Prisma] No bundled dev.db found. Searched:",
          candidatePaths
        );
      }
    }

    process.env.DATABASE_URL = `file:${tmpDbPath}`;
    return;
  }

  // Local development fallback
  if (!process.env.DATABASE_URL) {
    process.env.DATABASE_URL = "file:./dev.db";
  }
}

configureDatabaseUrl();

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
