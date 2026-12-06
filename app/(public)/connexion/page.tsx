import type { Metadata } from "next"

import { AuthShell } from "@/components/auth-shell"
import { APP_PAGES } from "@/core/page-and-routes"
import { NO_INDEX_METADATA } from "@/lib/no-index-metadata"
import { generateTitleMetadata, type PageProps } from "@/lib/page-metadata"
import { isAlreadyLogged } from "@/lib/redirection"

import { LoginForm } from "./components/form/login-form"

// Le formulaire des employés : rien à y trouver depuis un moteur de recherche.
export function generateMetadata(): Metadata {
  return {
    ...generateTitleMetadata({ title: APP_PAGES.signIn.label }),
    ...NO_INDEX_METADATA,
  }
}

export default async function ConnexionPage({ searchParams }: PageProps) {
  const { callbackUrl } = await searchParams
  // Déjà connecté : inutile de montrer le formulaire, direction le tableau de bord.
  await isAlreadyLogged()

  return (
    <AuthShell
      title="Connexion"
      description="Espace réservé aux employés de l'agence."
      note="Mot de passe oublié ? Contactez un responsable de l'agence."
    >
      <LoginForm
        callbackUrl={typeof callbackUrl === "string" ? callbackUrl : undefined}
      />
    </AuthShell>
  )
}
