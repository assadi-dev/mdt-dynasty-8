"use client"

import { PropertyGalleryCard } from "@/app/(public)/catalog/components/property-gallery-card"
import { CATALOG } from "@/constants/catalog"

import { useFetchSimilarProperties } from "../hooks/use-fetch-similar-properties"
import { pickSimilarProperties } from "../services/similar-properties.utils"
import { PropertySectionHeading } from "./property-section-heading"

const TEXTS = CATALOG.property.similar
const HEADING_ID = "fiche-bien-similaires"

// La section « Biens similaires » : les cartes du catalogue (`PropertyGalleryCard`, réutilisée telle quelle), quatre
// colonnes sur grand écran, trois, deux, puis une seule. La route en rend 5 au plus, la section **en montre 4**, sans le
// bien courant ni doublon (`pickSimilarProperties`).
// **Masquée quand il n'y a aucun bien** (après ce filtre) : `page.tsx` a préchargé la liste, la section est donc présente (ou
// absente) dès le HTML du serveur ; pendant un chargement ou après un échec, rien (une section secondaire ne montre ni
// squelette ni erreur). Elle ne reçoit que l'id du bien : elle lit ses propres données, se retire seule.
//
// Chaque `li` a pour clé l'id du bien (`data-catalog-card`), comme la grille du catalogue.
export function SimilarProperties({ propertyId }: { propertyId: string }) {
  const { data } = useFetchSimilarProperties(propertyId)
  const properties = pickSimilarProperties(data ?? [], propertyId)
  if (properties.length === 0) return null

  return (
    <section
      data-catalog-section="similar"
      aria-labelledby={HEADING_ID}
      className="flex flex-col gap-8"
    >
      <PropertySectionHeading
        id={HEADING_ID}
        eyebrow={TEXTS.eyebrow}
        title={TEXTS.title}
        accent={TEXTS.accent}
      />
      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {properties.map((property) => (
          <li key={property.id} data-catalog-card>
            <PropertyGalleryCard property={property} />
          </li>
        ))}
      </ul>
    </section>
  )
}
