import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const response = NextResponse.json({ success: true });

    response.cookies.set(AUTH_COOKIE_NAME, "", {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      maxAge: 0,
    });

    if (req.cookies.has("auth_token")) {
      response.cookies.set("auth_token", "", {
        httpOnly: true,
        path: "/",
        sameSite: "lax",
        maxAge: 0,
      });
    }

    return response;
  } catch (error) {
    console.error("Logout error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
