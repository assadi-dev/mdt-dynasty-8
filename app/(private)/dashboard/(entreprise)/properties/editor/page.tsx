import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { getPropertyAbilities } from "../services/properties.abilities"
import { PropertyEditorPageClient } from "./components/property-editor-page-client"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.propertiesEditor.label,
    description: APP_PAGES.propertiesEditor.description,
  })
}

// L'éditeur en mode création. Sans le droit d'ajouter un bien, il n'y a rien à faire ici : retour
// à la liste (l'API refuserait de toute façon l'enregistrement).
export default async function PropertiesEditorPage() {
  const { canCreate } = await getPropertyAbilities()
  if (!canCreate) redirect(APP_PAGES.manageProperties.path)

  return <PropertyEditorPageClient />
}
