import { dehydrate, HydrationBoundary } from "@tanstack/react-query"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"
import { getQueryClient } from "@/lib/query-client"
import { generateTitleMetadata, type PageProps } from "@/lib/page-metadata"

import { PropertyPageClient } from "./components/property-page-client"
import { CATALOG_PROPERTY } from "./services/catalog-property.queries"
import { loadCatalogProperty } from "./services/catalog-property.server"
import { toPropertySeoDescription } from "./services/catalog-property.utils"
import { SIMILAR_PROPERTIES } from "./services/similar-properties.queries"
import { loadSimilarProperties } from "./services/similar-properties.server"

// Le titre de l'onglet : le nom du bien ; sa description : l'accroche et le début du texte ; sa carte de partage : la
// photo de couverture (cf. decisions/referencement.md). Pour un bien introuvable,
// le titre générique du registre (`APP_PAGES.catalogProperty(id)`) : rien ne dit si le bien existe hors du catalogue, et
// la page appelle `notFound()`. La lecture est partagée avec la page (`cache`) : une seule par requête.
export async function generateMetadata({
  params,
}: PageProps<{ id: string }>): Promise<Metadata> {
  const { id } = await params
  const property = await loadCatalogProperty(id)
  if (!property) {
    const page = APP_PAGES.catalogProperty(id)
    return generateTitleMetadata({
      title: page.label,
      description: page.description,
    })
  }
  const cover = property.photos[0]
  return generateTitleMetadata({
    title: CATALOG.property.seo.title(property.name),
    description: toPropertySeoDescription(property),
    canonical: APP_PAGES.catalogProperty(property.id).path,
    shareImage: cover && { url: cover.url, alt: property.name },
  })
}

// La fiche publique d'un bien (`/properties/[id]`, maquette `HJoQI`, cf. maquette/decisions/fiche-bien-catalogue.md et
// decisions/fiche-du-bien.md).
//
// 1. **Lecture du bien avant tout rendu** (aucun `loading.tsx` ni `Suspense` au-dessus) : s'il n'est pas lisible (id mal
//    formé ou inconnu, bien supprimé, hors ligne ou sans photo : le service lève `NotFound`), `notFound()` rend
//    `not-found.tsx` avec un vrai statut **404** (et `noindex`), puisque rien n'a encore été envoyé.
// 2. **Préchargement** (`HydrationBoundary`) de la fiche — la même lecture, mémorisée par `cache` — et des biens
//    similaires (`catalogSimilar`, 5 au plus, la section en montre 4) : le HTML contient déjà la fiche et, s'il y en a, la
//    section des biens similaires (masquée sinon) ; les hooks client les relisent dans le cache sans requête. Un
//    préchargement des biens similaires qui rate ne casse rien : la section reste absente, le navigateur réessaie.
//
// Les lectures passent **directement par le service public** (une URL relative ne se résout pas côté serveur).
export default async function Page({ params }: PageProps<{ id: string }>) {
  const { id } = await params
  const property = await loadCatalogProperty(id)
  if (!property) notFound()

  const queryClient = getQueryClient()
  queryClient.setQueryData(CATALOG_PROPERTY.detail(id), property)
  await queryClient.prefetchQuery({
    queryKey: SIMILAR_PROPERTIES.collection(id),
    queryFn: () => loadSimilarProperties(id),
  })

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <PropertyPageClient propertyId={id} />
    </HydrationBoundary>
  )
}
