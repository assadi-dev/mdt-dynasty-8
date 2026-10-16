// Routes partagées entre proxy.ts, l'auth et les pages. Les pages correspondantes
// n'existent pas encore (socle backend) : seules les URL sont figées ici.
export const ROUTES = {
  signIn: "/connexion",
  changePassword: "/changer-mot-de-passe",
  backOffice: "/tableau-de-bord",
} as const
