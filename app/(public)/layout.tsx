import { redirectIfNoAdminAccount } from "@/lib/redirection"

// Pages publiques : elles suivent le mode du visiteur (Ivoire en clair, lux en sombre, cf. `app/globals.css`).
// Les zones posées sur une photo, la navbar et le pied de page sont des îlots encre (classe `dark`).
// Tant qu'aucun compte Admin n'existe, tout le groupe renvoie vers la création de l'Admin
// (la page de création doit donc vivre hors de `(public)`).
export default async function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await redirectIfNoAdminAccount()
  return <div className="min-h-svh">{children}</div>
}
