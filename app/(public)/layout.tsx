import { redirectIfNoAdminAccount } from "@/lib/redirection"

// Pages publiques : thème V4 « lux » (maquette/design-tokens-v4.md). Les composants
// shadcn y prennent la palette lux via les variables redéfinies sous `.theme-lux`.
// Tant qu'aucun compte Admin n'existe, tout le groupe renvoie vers la création de l'Admin
// (la page de création doit donc vivre hors de `(public)`).
export default async function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await redirectIfNoAdminAccount()
  return <div className="theme-lux min-h-svh">{children}</div>
}
