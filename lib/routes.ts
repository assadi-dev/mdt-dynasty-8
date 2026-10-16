// Routes partagées entre proxy.ts, l'auth et les pages. Les pages correspondantes
// n'existent pas encore (socle backend) : seules les URL sont figées ici.
export const ROUTES = {
  signIn: "/connexion",
  changePassword: "/changer-mot-de-passe",
  // URL prévue du back-office (proxy, callbackUrl) ; la page existante est `/dashboard`.
  backOffice: "/tableau-de-bord",
  dashboard: "/dashboard",
  // Premier lancement : aucun compte Admin en base (cf. `redirectIfNoAdminAccount`).
  createAdmin: "/creer-admin",
} as const
