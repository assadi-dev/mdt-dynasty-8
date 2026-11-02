import type { MetadataRoute } from "next"

import { APP_PAGES } from "@/core/page-and-routes"

// `/robots.txt` : seules les pages publiques (le catalogue, la connexion) sont explorées.
// Tout ce qui demande une connexion (back-office, administration, profil) et la création du
// premier Admin est exclu ; ces pages portent aussi `noindex` (`NO_INDEX_METADATA`), au cas où
// un moteur les connaîtrait par un lien.
// L'API est exclue, sauf `/api/v1/media` : elle sert sans compte les photos du catalogue.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: [APP_PAGES.catalog.path, "/api/v1/media"],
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
