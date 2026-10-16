import { NextResponse } from "next/server"

// Placeholder : laisse tout passer. La protection du back-office (session Better Auth,
// redirection vers la connexion, comptes bloqués) sera branchée ici avec l'auth.
// La protection réelle reste revérifiée côté serveur dans chaque action / route.
export function proxy() {
  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
}
