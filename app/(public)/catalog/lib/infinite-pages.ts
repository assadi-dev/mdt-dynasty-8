// La page suivante d'un défilement infini du catalogue public (`getNextPageParam`), ou `undefined` quand la dernière est
// chargée. La forme est celle de `Paginated<T>` : `/properties` et `/decorators` la partagent.
export const nextCatalogPage = ({
  page,
  pageCount,
}: {
  page: number
  pageCount: number
}) => (page < pageCount ? page + 1 : undefined)
