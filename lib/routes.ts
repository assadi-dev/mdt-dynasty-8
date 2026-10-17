// Routes partagées entre proxy.ts, l'auth et les pages. Les pages correspondantes
// n'existent pas encore (socle backend) : seules les URL sont figées ici.
export const ROUTES = {
  // Accueil du catalogue public.
  catalog: "/",
  signIn: "/connexion",
  // URL prévue du back-office (proxy, callbackUrl) ; la page existante est `/dashboard`.
  backOffice: "/tableau-de-bord",
  dashboard: "/dashboard",
  // Premier lancement : aucun compte Admin en base (cf. `redirectIfNoAdminAccount`).
  createAdmin: "/creer-admin",
} as const

// Pages du back-office, dans l'ordre de la sidebar. Elles sont créées au fil des features :
// tant qu'une page n'existe pas, son lien mène à une 404.
export const DASHBOARD_ROUTES = {
  home: ROUTES.dashboard,
  trombinoscope: "/dashboard/trombinoscope",
  properties: "/dashboard/biens",
  featuredProperties: "/dashboard/biens-exception",
  gallery: "/dashboard/galerie",
  saleLocations: "/dashboard/locations-ventes",
  clients: "/dashboard/clients",
  availability: "/dashboard/disponibilites",
  employees: "/dashboard/employes",
  accounting: "/dashboard/comptabilite",
  supplies: "/dashboard/fournitures",
  impound: "/dashboard/fourriere",
  accounts: "/dashboard/comptes",
  roles: "/dashboard/roles",
  audit: "/dashboard/journal-audit",
  profile: "/dashboard/profil",
} as const
