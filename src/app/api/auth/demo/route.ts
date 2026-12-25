// app/api/auth/demo/route.ts — one-click sign in to the shared demo account
import { NextResponse, type NextRequest } from "next/server";
import type { ProfileResponse } from "@/types/api";
import { backendFetch, readJsonBody } from "@/lib/server/backend";
import { rejectInvalidOrigin, setAuthCookie } from "@/lib/server/auth";

export async function POST(request: NextRequest) {
  const originError = rejectInvalidOrigin(request);
  if (originError) return originError;

  try {
    const loginResponse = await backendFetch("/demo-login", { method: "POST" });
    const loginData = await readJsonBody(loginResponse);

    if (!loginResponse.ok) {
      return NextResponse.json(loginData, { status: loginResponse.status });
    }

    const { token } = loginData as { token?: string };

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Login response did not include a token" },
        { status: 502 }
      );
    }

    const profileResponse = await backendFetch("/profile", {}, token);
    const profileData = await readJsonBody(profileResponse);

    if (!profileResponse.ok) {
      return NextResponse.json(profileData, { status: profileResponse.status });
    }

    const response = NextResponse.json({
      user: (profileData as ProfileResponse).user,
    });
    setAuthCookie(response, token);
    return response;
  } catch {
    return NextResponse.json(
      { success: false, message: "Unable to reach the API server" },
      { status: 502 }
    );
  }
}
