import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata, type PageProps } from "@/lib/page-metadata"

import { getClientDetailAbilities } from "../services/clients.abilities"
import { ClientDetailPageClient } from "./components/client-detail-page-client"

// Le nom du client est un titre de page, pas de l'onglet du navigateur : l'onglet dit « Fiche
// client ». Le titre et le fil d'Ariane de la topbar, eux, portent le nom (`usePageHeader`).
export async function generateMetadata({
  params,
}: PageProps<{ id: string }>): Promise<Metadata> {
  const { id } = await params
  return generateTitleMetadata({ title: APP_PAGES.client(id).label })
}

// La fiche d'un client (maquette « BO Client Détail V4 - Bento »). Les données se chargent côté
// navigateur (routes API + TanStack Query) : la page ne calcule que ce que l'utilisateur peut
// faire, pour masquer « Modifier » et « Supprimer » s'ils sont refusés, et ne pas lire les contrats ni les
// types de bien que l'API lui refuserait.
export default async function ClientDetailPage({
  params,
}: PageProps<{ id: string }>) {
  const { id } = await params
  const abilities = await getClientDetailAbilities()

  return <ClientDetailPageClient id={id} {...abilities} />
}
