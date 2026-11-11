import type { ListCatalogDecoratorsDto } from "@/features/decorators/dto/schema"
import { DecoratorsServicesImpl } from "@/features/decorators/services"

// La lecture des décorateurs **côté serveur**, pour le préchargement de `page.tsx` : une URL relative
// (`/api/v1/decorators/catalog`) ne se résout pas ici, on appelle donc le service public directement. Ce fichier n'est importé
// que par la page (un Server Component) : jamais par un hook ou un composant client, le service tire l'accès à la base dans le
// navigateur.
export function loadCatalogDecorators(query: ListCatalogDecoratorsDto) {
  return DecoratorsServicesImpl.catalogCollections(query)
}
