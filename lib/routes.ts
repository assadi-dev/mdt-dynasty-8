// Routes partagées entre proxy.ts, l'auth et les pages. Les pages correspondantes

import { NavSectionName } from "@/components/shared/DashboardLayout/types/navigation"
import { APP_PAGES } from "@/core/page-and-routes"

// n'existent pas encore (socle backend) : seules les URL sont figées ici.
export const ROUTES = {
  // Accueil du catalogue public.
  catalog: APP_PAGES.catalog.path,
  signIn: APP_PAGES.signIn.path,
  // Consentement OAuth d'un assistant IA (serveur MCP).
  consent: APP_PAGES.consent.path,
  // URL prévue du back-office (proxy, callbackUrl) ; la page existante est `/dashboard`.
  backOffice: APP_PAGES.dashboard.path,
  dashboard: APP_PAGES.dashboard.path,
  // Premier lancement : aucun compte Admin en base (cf. `redirectIfNoAdminAccount`).
  createAdmin: APP_PAGES.createAdmin.path,
} as const

// Pages du back-office, dans l'ordre de la sidebar. Elles sont créées au fil des features :
// tant qu'une page n'existe pas, son lien mène à une 404.
export const DASHBOARD_ROUTES = {
  home: APP_PAGES.dashboard.path,
} as const

export const DASHBOARD_SECTIONS: Record<string, NavSectionName> = {
  dashboard: "Tableau de bord",
  agenceImmobiliere: "Agence Immobilière",
  gestionEntreprise: "Gestion de l'entreprise",
  administration: "Administration",
} as const
