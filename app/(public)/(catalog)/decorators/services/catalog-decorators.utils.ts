import type {
  ListCatalogDecoratorsDto,
  PublicDecorator,
} from "@/features/decorators/dto/schema"

// Taille de chaque page du défilement infini : 12 se divise par 2, 3 et 4, les colonnes de la grille selon la largeur.
// Chaque page remplit donc des rangées entières ; seule la dernière peut rester incomplète (cases vides).
export const CATALOG_DECORATORS_PAGE_SIZE = 12

// La requête de la page, la même côté serveur (préchargement) et navigateur, donc la même clé de cache. Sans `page` : c'est
// le paramètre de page de la requête infinie. Pas d'état d'URL : la page n'a ni filtre, ni recherche, ni tri.
export const CATALOG_DECORATORS_QUERY = {
  pageSize: CATALOG_DECORATORS_PAGE_SIZE,
} as const satisfies Omit<ListCatalogDecoratorsDto, "page">

// Les décorateurs chargés, page après page, chacun une seule fois. La pagination se fait par décalage : un décorateur inscrit
// entre deux pages décale la liste d'un cran, et le dernier de la page d'avant revient en tête de la suivante. Sans ce tri,
// deux cartes auraient la même clé.
export function toCatalogDecorators(pages: { items: PublicDecorator[] }[]) {
  const decorators = new Map<string, PublicDecorator>()
  for (const page of pages) {
    for (const decorator of page.items) {
      if (!decorators.has(decorator.id)) decorators.set(decorator.id, decorator)
    }
  }
  return [...decorators.values()]
}
