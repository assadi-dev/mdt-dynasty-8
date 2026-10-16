import type { Metadata } from "next"

import { AuthShell } from "@/components/auth-shell"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { CreateAdminForm } from "./components/form/create-admin-form"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: "Création de l'Admin",
  })
}

export default function CreerAdminPage() {
  return (
    <AuthShell
      title="Premier lancement"
      description="Aucun compte Admin n'existe encore. Créez le premier : il dispose de tous les droits."
      note="Cette page n'est accessible qu'avant la création du premier Admin."
    >
      <CreateAdminForm />
    </AuthShell>
  )
}
