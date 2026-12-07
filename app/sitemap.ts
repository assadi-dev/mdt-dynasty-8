import type { MetadataRoute } from "next"
import { connection } from "next/server"

import { ENV } from "@/core/env"
import { APP_PAGES } from "@/core/page-and-routes"
import { MAX_PAGE_SIZE } from "@/core/params"
import { PropertiesServicesImpl } from "@/features/properties/services"

// Les ids de tous les biens du catalogue public, page par page (le service en rend `MAX_PAGE_SIZE` au plus à la fois).
async function catalogPropertyIds(): Promise<string[]> {
  const ids: string[] = []
  for (let page = 1, pageCount = 1; page <= pageCount; page++) {
    const result = await PropertiesServicesImpl.catalogCollections({
      page,
      pageSize: MAX_PAGE_SIZE,
    })
    ids.push(...result.items.map((property) => property.id))
    pageCount = result.pageCount
  }
  return ids
}

// `/sitemap.xml` : les pages publiques du catalogue et la fiche de chaque bien catalogué (en ligne, avec une photo).
// Sans lui, un moteur ne découvre que les biens liés dans le premier rendu : la suite du catalogue arrive au défilement.
// La connexion n'y est pas (`noindex`).
//
// `connection()` : lu en base à chaque demande, jamais figé au build. Une lecture qui échoue répond une erreur (le moteur
// repassera) plutôt qu'un sitemap amputé de ses biens.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection()

  const paths = [
    APP_PAGES.catalog.path,
    APP_PAGES.catalogProperties.path,
    APP_PAGES.catalogDecorators.path,
    ...(await catalogPropertyIds()).map(
      (id) => APP_PAGES.catalogProperty(id).path
    ),
  ]

  return paths.map((path) => ({
    url: new URL(path, ENV.BETTER_AUTH_URL).toString(),
  }))
}
