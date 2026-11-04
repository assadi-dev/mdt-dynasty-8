import type { Metadata } from "next"

import { NO_INDEX_METADATA } from "@/lib/no-index-metadata"
import { redirectIfAdminAccountExists } from "@/lib/redirection"

// Création du premier Admin : jamais indexée (cf. `app/robots.ts`).
export function generateMetadata(): Metadata {
  return NO_INDEX_METADATA
}

// Premier lancement : même thème V4 « lux » que `(public)`, mais ce groupe n'est accessible
// que tant qu'aucun compte Admin n'existe (sinon, retour à la connexion). Il vit hors de
// `(public)` : le layout de `(public)` fait l'inverse et renvoie ici quand il n'y a pas
// d'Admin, les deux se renverraient la balle en boucle.
export default async function SetupLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await redirectIfAdminAccountExists()
  return <div className="theme-lux min-h-svh">{children}</div>
}
