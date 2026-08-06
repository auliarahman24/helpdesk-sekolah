import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decode } from "next-auth/jwt";

/**
 * Role-based route protection using Next.js 16 proxy convention.
 * 
 * IMPORTANT: This file runs in the Edge Runtime. It CANNOT import Prisma
 * or any Node.js-only modules. We use JWT decoding directly instead of
 * the full `auth()` helper to avoid pulling in Prisma via the import chain.
 */
const AKSES_ROLE: Record<string, string[]> = {
  "/tiket": ["pengguna", "operator", "administrator"],
  "/kelola/pemantauan": ["operator", "administrator"],
  "/kelola": ["administrator"],
  "/pengaturan": ["pengguna", "operator", "administrator"],
};

const RUTE_PUBLIK = ["/", "/masuk", "/pengaduan", "/lacak", "/transparansi", "/api/layanan/publik", "/api/tiket/tamu", "/api/tiket/lacak", "/api/cron"];

function isPublicRoute(pathname: string): boolean {
  return RUTE_PUBLIK.some(
    (rute) => pathname === rute || pathname.startsWith(rute + "/")
  );
}

function getRequiredRoles(pathname: string): string[] | null {
  for (const [prefix, roles] of Object.entries(AKSES_ROLE)) {
    if (pathname === prefix || pathname.startsWith(prefix + "/")) return roles;
  }
  return null;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip public routes and API routes that handle their own auth
  if (isPublicRoute(pathname)) {
    return NextResponse.next();
  }

  // Decode JWT directly from cookie — Edge-compatible, no Prisma needed
  const secret = process.env.AUTH_SECRET;
  let token: { peran?: string; sub?: string } | null = null;

  try {
    const cookieName = process.env.NODE_ENV === "production"
      ? "__Secure-authjs.session-token"
      : "authjs.session-token";
    const raw = request.cookies.get(cookieName)?.value;
    if (raw && secret) {
      token = await decode({ token: raw, secret, salt: cookieName });
    }
  } catch {
    // Invalid or expired token — treat as unauthenticated
  }

  // Redirect unauthenticated users to login
  if (!token) {
    const loginUrl = new URL("/masuk", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Check role-based access
  const requiredRoles = getRequiredRoles(pathname);
  if (requiredRoles && !requiredRoles.includes(token.peran || "")) {
    return NextResponse.redirect(new URL("/tiket", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt
     * - uploads (user uploaded files)
     * - Static file extensions: images, fonts, icons, manifests
     */
    "/((?!api|_next/static|_next/image|favicon\\.ico|sitemap\\.xml|robots\\.txt|uploads|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|woff|woff2|ttf|otf|eot|mp4|mp3|pdf|json|txt|xml|css|js)$).*)",
  ],
};
