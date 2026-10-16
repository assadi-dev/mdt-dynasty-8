import { getSessionCookie } from "better-auth/cookies"
import { NextResponse, type NextRequest } from "next/server"

import { AUTH_COOKIE_PREFIX } from "@/lib/auth-cookie"
import { ROUTES } from "@/lib/routes"

// Contrôle optimiste : présence du cookie de session uniquement (pas d'accès base).
// La session, le statut du compte et les permissions sont revérifiés côté serveur par
// `AccountsServicesImpl.requireUser()` / `requirePermission()` dans chaque service.
export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request, {
    cookiePrefix: AUTH_COOKIE_PREFIX,
  })
  if (sessionCookie) return NextResponse.next()

  const signInUrl = new URL(ROUTES.signIn, request.url)
  signInUrl.searchParams.set(
    "callbackUrl",
    request.nextUrl.pathname + request.nextUrl.search
  )
  return NextResponse.redirect(signInUrl)
}

export const config = {
  matcher: ["/tableau-de-bord/:path*"],
}
