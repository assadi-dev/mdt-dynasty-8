import type { MetadataRoute } from "next"
import { connection } from "next/server"

import { ENV } from "@/core/env"
import { APP_PAGES } from "@/core/page-and-routes"

// `/robots.txt` : seules les pages publiques (le catalogue, la connexion) sont explorées. La connexion reste explorable
// pour que son `noindex` soit lu.
// Tout ce qui demande une connexion (back-office, administration, profil) et la création du
// premier Admin est exclu ; ces pages portent aussi `noindex` (`NO_INDEX_METADATA`), au cas où
// un moteur les connaîtrait par un lien.
// L'API est exclue, sauf `/api/v1/media` : elle sert sans compte les photos du catalogue. Pas de `Allow: /` : tout est
// autorisé par défaut, et un robot qui s'arrête à la première règle qui convient ignorerait les interdictions.
// `connection()` : l'adresse du sitemap vient de l'environnement du serveur qui tourne, pas de celui du build.
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection()
  return {
    sitemap: new URL("/sitemap.xml", ENV.BETTER_AUTH_URL).toString(),
    rules: {
      userAgent: "*",
      allow: "/api/v1/media",
      disallow: [
        APP_PAGES.dashboard.path,
        APP_PAGES.accounts.path,
        APP_PAGES.roles.path,
        APP_PAGES.audit.path,
        APP_PAGES.profile.path,
        APP_PAGES.createAdmin.path,
        "/api/",
      ],
    },
  }
}
