import { NextResponse } from "next/server";
import path from "path";
import fs from "fs";

export async function GET() {
  const info: Record<string, unknown> = {
    cwd: process.cwd(),
    dirname: __dirname,
    env_DATABASE_URL: process.env.DATABASE_URL ? "[SET]" : "[NOT SET]",
    env_VERCEL: process.env.VERCEL,
    env_NODE_ENV: process.env.NODE_ENV,
    tmpDevDbExists: fs.existsSync("/tmp/dev.db"),
  };

  // Check candidate paths for dev.db
  const candidates = [
    path.join(process.cwd(), "prisma", "dev.db"),
    path.join(process.cwd(), "dev.db"),
    path.resolve("prisma", "dev.db"),
    path.join(__dirname, "..", "..", "prisma", "dev.db"),
    path.join(__dirname, "..", "prisma", "dev.db"),
    path.join(__dirname, "dev.db"),
  ];

  info.candidatePaths = candidates.map((p) => ({
    path: p,
    exists: fs.existsSync(p),
  }));

  // List contents of cwd
  try {
    info.cwdContents = fs.readdirSync(process.cwd());
  } catch (e) {
    info.cwdContents = `Error: ${e}`;
  }

  // List prisma directory if it exists
  const prismaDir = path.join(process.cwd(), "prisma");
  try {
    if (fs.existsSync(prismaDir)) {
      info.prismaContents = fs.readdirSync(prismaDir);
    } else {
      info.prismaContents = "Directory does not exist";
    }
  } catch (e) {
    info.prismaContents = `Error: ${e}`;
  }

  // Try to actually connect to prisma
  try {
    const { prisma } = await import("@/lib/prisma");
    const userCount = await prisma.user.count();
    info.dbConnection = "OK";
    info.userCount = userCount;
  } catch (e) {
    info.dbConnection = `Error: ${e instanceof Error ? e.message : String(e)}`;
  }

  return NextResponse.json(info, { status: 200 });
}
