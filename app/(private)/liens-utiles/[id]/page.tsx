import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata, type PageProps } from "@/lib/page-metadata"

import { LinkBrowserPageClient } from "./components/link-browser-page-client"

// Le titre du lien est un titre de page, pas de l'onglet du navigateur : l'onglet dit « Lien utile ».
// Le titre et le fil d'Ariane de la topbar, eux, portent le titre du lien (`usePageHeader`).
export async function generateMetadata({
  params,
}: PageProps<{ id: string }>): Promise<Metadata> {
  const { id } = await params
  return generateTitleMetadata({
    title: APP_PAGES.link(id).label,
    description: APP_PAGES.link(id).description,
  })
}

// Le navigateur intégré d'un lien utile (maquette « Navigateur intégré »). Les données se chargent
// côté navigateur (routes API + TanStack Query) : l'API ne montre un lien qu'à qui peut le voir.
export default async function LinkBrowserPage({
  params,
}: PageProps<{ id: string }>) {
  const { id } = await params
  return <LinkBrowserPageClient id={id} />
}
