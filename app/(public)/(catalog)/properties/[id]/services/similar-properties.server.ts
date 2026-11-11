import { PropertiesServicesImpl } from "@/features/properties/services"

// La lecture des biens similaires **côté serveur**, pour le préchargement de `page.tsx` : la section est (ou n'est pas)
// dans le HTML dès le premier rendu. Une URL relative ne se résout pas ici : on appelle donc le service public directement,
// la vraie lecture en base. Ce fichier n'est importé que par la page (un Server Component) : jamais par un hook ou un
// composant client, le service tire l'accès à la base dans le navigateur.
export function loadSimilarProperties(id: string) {
  return PropertiesServicesImpl.catalogSimilar(id)
}
