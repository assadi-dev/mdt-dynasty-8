import { dehydrate, HydrationBoundary } from "@tanstack/react-query"
import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { getQueryClient } from "@/lib/query-client"
import { generateTitleMetadata, type PageProps } from "@/lib/page-metadata"

import { DecoratorsPageClient } from "./components/decorators-page-client"
import { CATALOG_DECORATORS } from "./services/catalog-decorators.queries"
import { loadCatalogDecorators } from "./services/catalog-decorators.server"
import {
  loadCatalogDecoratorsSearchParams,
  toCatalogDecoratorsQuery,
} from "./services/catalog-decorators.utils"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.catalogDecorators.seo.title,
    description: APP_PAGES.catalogDecorators.seo.description,
    canonical: APP_PAGES.catalogDecorators.path,
  })
}

// La page publique des décorateurs (`/decorators`, cf. decisions/decorateurs.md) : un panneau de recherche et de tri, puis
// les décorateurs en défilement infini, les plus récents d'abord par défaut. La navbar et le pied de page viennent du layout du
// groupe `(catalog)`.
//
// **Préchargement côté serveur** (`prefetchInfiniteQuery` + `HydrationBoundary`), comme `/properties` : la page lit la
// recherche et le tri de l'URL avec les mêmes parseurs que le navigateur (`loadCatalogDecoratorsSearchParams`), en tire la
// même requête, donc la même clé de cache, et précharge la première page. Le HTML reçu contient déjà les cartes
// (référencement, aucun squelette) ; un lien partagé (`/decorators?search=perez`) s'ouvre sur ses résultats. Le navigateur
// charge les pages suivantes par la route. Un préchargement n'échoue jamais : si la lecture rate ici, le navigateur réessaie.
//
// La lecture passe **directement par le service public** (une URL relative ne se résout pas côté serveur). La page est rendue
// à chaque requête : le layout `(public)` sort tout le groupe du prérendu (`connection()`, `redirectIfNoAdminAccount`).
export default async function Page({ searchParams }: PageProps) {
  const query = toCatalogDecoratorsQuery(
    await loadCatalogDecoratorsSearchParams(searchParams)
  )

  const queryClient = getQueryClient()
  await queryClient.prefetchInfiniteQuery({
    queryKey: CATALOG_DECORATORS.collectionInfinite(query),
    queryFn: ({ pageParam }) =>
      loadCatalogDecorators({ ...query, page: pageParam }),
    initialPageParam: 1,
  })

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <DecoratorsPageClient />
    </HydrationBoundary>
  )
}
