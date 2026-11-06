import { cache } from "react"

import { NotFound } from "@/core/http/http-errors"
import { PropertiesServicesImpl } from "@/features/properties/services"

// La lecture de la fiche **côté serveur**, pour `generateMetadata` et le préchargement de `page.tsx` : une URL relative ne
// se résout pas ici, on appelle donc le service public directement, la vraie lecture en base. Ce fichier n'est importé que
// par la page (un Server Component) : jamais par un hook ou un composant client, le service tire l'accès à la base dans le
// navigateur.
//
// **Une seule lecture par requête** : `cache` de React mémorise le résultat pour la durée d'un rendu serveur, donc
// `generateMetadata` (le titre : le nom du bien) et la page (le préchargement) partagent la même lecture (cf.
// `node_modules/next/dist/docs/01-app/01-getting-started/14-metadata-and-og-images.md`).
//
// `null` : le bien n'est pas lisible (`NotFound` du service : id mal formé ou inconnu, bien supprimé, hors ligne ou sans
// photo). Toute autre erreur remonte (une panne n'est pas une page introuvable).
export const loadCatalogProperty = cache(async (id: string) => {
  try {
    return await PropertiesServicesImpl.catalogDetail(id)
  } catch (error) {
    if (error instanceof NotFound) return null
    throw error
  }
})
