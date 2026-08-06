import { handlers } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp, RATE_LIMIT_AUTH } from "@/lib/rate-limit";

export const { GET } = handlers;

export async function POST(req: NextRequest) {
  // Rate limit login attempts
  const ip = getClientIp(req);
  const rl = checkRateLimit(`auth:${ip}`, RATE_LIMIT_AUTH);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan login. Coba lagi nanti." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) } }
    );
  }

  // Delegate to NextAuth handler
  const response = await handlers.POST(req);

  // Check if it's a redirect to error page (302)
  const location = response.headers.get("location");
  if (location && location.includes("error=")) {
    return NextResponse.json(
      { error: "Unauthorized", message: "Nomor induk atau kata sandi salah" },
      { status: 401 }
    );
  }

  // Check if the response is JSON and contains an error redirect URL (200 with error redirect)
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    try {
      const clone = response.clone();
      const data = await clone.json();
      if (
        data &&
        typeof data === "object" &&
        "url" in data &&
        typeof data.url === "string" &&
        data.url.includes("error=")
      ) {
        return NextResponse.json(
          { error: "Unauthorized", message: "Nomor induk atau kata sandi salah" },
          { status: 401 }
        );
      }
    } catch (e) {
      // Ignore parsing errors
    }
  }

  return response;
}
