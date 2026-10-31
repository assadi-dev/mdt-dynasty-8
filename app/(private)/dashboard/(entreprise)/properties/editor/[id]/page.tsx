import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata, type PageProps } from "@/lib/page-metadata"

import { getPropertyAbilities } from "../../services/properties.abilities"
import { PropertyEditorPageClient } from "../components/property-editor-page-client"

// Le nom du bien est un titre de page, pas de l'onglet du navigateur : l'onglet dit « Modifier le
// bien ». Le titre et le fil d'Ariane de la topbar, eux, portent le nom (`usePageHeader`).
export async function generateMetadata({
  params,
}: PageProps<{ id: string }>): Promise<Metadata> {
  const { id } = await params
  const page = APP_PAGES.propertyEditor(id)
  return generateTitleMetadata({
    title: page.label,
    description: page.description,
  })
}

// L'éditeur en mode modification. Sans le droit de modifier un bien, retour à la liste ; « Supprimer »
// est masqué s'il est refusé.
export default async function PropertyEditorPage({
  params,
}: PageProps<{ id: string }>) {
  const { id } = await params
  const { canUpdate, canDelete } = await getPropertyAbilities()
  if (!canUpdate) redirect(APP_PAGES.manageProperties.path)

  return <PropertyEditorPageClient id={id} canDelete={canDelete} />
}
