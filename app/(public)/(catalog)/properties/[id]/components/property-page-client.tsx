"use client"

import { ListError } from "@/components/shared/ListStates/list-states"
import { NotFound } from "@/core/http/http-errors"

import { useFetchCatalogProperty } from "../hooks/use-fetch-catalog-property"
import { PropertyDescription } from "./property-description"
import { PropertyHeader, PROPERTY_TITLE_ID } from "./property-header"
import { PropertyLocation } from "./property-location"
import { PropertyNotFound } from "./property-not-found"
import { PropertyPhotoViewer } from "./property-photo-viewer"
import { PropertyPrices } from "./property-prices"
import { PropertySkeleton } from "./property-skeleton"
import { SimilarProperties } from "./similar-properties"

// La fiche publique d'un bien (`/properties/[id]`, maquette `HJoQI`) : l'en-tête (nom, accroche, état, type, catégorie,
// prix), la galerie, la description, la localisation, puis les biens similaires. Pas de section « Caractéristiques »
// (exclue). La navbar (lien « Biens » allumé) et le pied de page viennent du layout du groupe `(catalog)`.
//
// `page.tsx` a préchargé la fiche et les biens similaires : le premier rendu a tout, sans squelette. **Chaque section est
// un composant à part**, qui ne reçoit que ses données : la retirer ne touche pas aux autres. Les sections facultatives
// sont décidées par la projection (`description`, `mapView` à `null`) ou par leurs données (biens similaires) — jamais
// masquées après coup par le navigateur.
//
// États :
// - `NotFound` à la relecture (le bien vient d'être retiré du catalogue) : la même page « introuvable » que le serveur,
//   même si une fiche était déjà affichée ;
// - pas encore de fiche (préchargement raté) : un squelette, puis la fiche ; une autre erreur : « Réessayer ».
//
// **Mouvement laissé à `animation-expert`** : `data-catalog-header`, `data-catalog-prices`, `data-catalog-gallery`
// (`data-catalog-photo`, `data-catalog-thumb`), `data-catalog-section="description" | "location" | "similar"`
// (`data-catalog-heading`, `data-catalog-card`) ; aucun mouvement ajouté ici.
export function PropertyPageClient({ propertyId }: { propertyId: string }) {
  const { data: property, error, refetch } = useFetchCatalogProperty(propertyId)

  if (error instanceof NotFound) return <PropertyNotFound />

  return (
    <main className="min-h-svh bg-lux-ink pt-36 pb-24 lg:pt-44 lg:pb-32">
      <div className="mx-auto flex w-full max-w-360 flex-col gap-16 px-4 sm:px-6 md:px-10 lg:gap-24 xl:px-16">
        {property ? (
          <article
            aria-labelledby={PROPERTY_TITLE_ID}
            className="flex flex-col gap-16 lg:gap-24"
          >
            <div className="flex flex-col gap-8 lg:gap-10">
              <PropertyHeader
                property={property}
                aside={<PropertyPrices prices={property.prices} />}
              />
              <PropertyPhotoViewer photos={property.photos} />
            </div>
            {property.description && (
              <PropertyDescription description={property.description} />
            )}
            {property.mapView && (
              <PropertyLocation mapView={property.mapView} />
            )}
          </article>
        ) : error ? (
          <ListError onRetry={() => void refetch()} />
        ) : (
          <PropertySkeleton />
        )}
        <SimilarProperties propertyId={propertyId} />
      </div>
    </main>
  )
}
