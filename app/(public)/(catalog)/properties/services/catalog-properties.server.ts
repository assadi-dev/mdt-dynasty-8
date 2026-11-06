import type { ListCatalogPropertiesDto } from "@/features/properties/dto/schema"
import { PropertiesServicesImpl } from "@/features/properties/services"

// La lecture du catalogue **côté serveur**, pour le préchargement de `page.tsx` : une URL relative
// (`/api/v1/properties/catalog`) ne se résout pas ici, on appelle donc le service public directement, la vraie lecture en
// base. Ce fichier n'est importé que par la page (un Server Component) : jamais par un hook ou un composant client, le
// service tire l'accès à la base dans le navigateur.
export function loadCatalogProperties(query: ListCatalogPropertiesDto) {
  return PropertiesServicesImpl.catalogCollections(query)
}
