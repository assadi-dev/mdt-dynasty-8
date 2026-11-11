"use client"

import { MapPin } from "lucide-react"

import { GtaMap } from "@/components/shared/Map/gta-map"
import { CATALOG } from "@/constants/catalog"
import type { PropertyMapView } from "@/features/properties/dto/schema"

import { useGtaAddress } from "../hooks/use-gta-address"
import { PropertySectionHeading } from "./property-section-heading"

const TEXTS = CATALOG.property.location
const HEADING_ID = "fiche-bien-localisation"

// La section Localisation : la carte de Los Santos, avec le repère du bien **au centre** de la vue, puis la légende — la
// rue et le quartier du repère (`findGtaAddress`), jamais l'adresse libre du bien. La page ne la rend que si le bien a un
// repère (`mapView` à `null` sinon, décidé par la projection) : jamais de section vide ni de carte sans repère.
//
// - **Centrée sur le repère** : la carte part du repère (`positions`) et de son zoom enregistré (`zoom`), **pas** du centre
//   enregistré (`mapView.center`, la vue que l'agent avait en plaçant le repère : elle peut le laisser au bord du cadre, ou
//   hors du cadre). Le bouton « Centrer sur le repère » y revient après un déplacement.
// - **Interactive** : on la déplace (glisser, flèches du clavier) et on zoome (boutons `+` et `−`, pincement sur un écran
//   tactile). La molette ne zoome qu'avec Ctrl ou ⌘ (`wheelZoom="modifier"`) : seule, elle fait défiler la page, que la
//   carte, posée au milieu, ne doit pas bloquer. Une étiquette le dit dès la largeur tablette.
//
// La carte (Leaflet) ne se charge que dans le navigateur : un squelette tient sa place (`GtaMap`), la section a donc sa
// hauteur dès le HTML du serveur. La légende arrive après (polygones chargés depuis GitHub) ; sans lieu connu, rien.
export function PropertyLocation({ mapView }: { mapView: PropertyMapView }) {
  const { data: address } = useGtaAddress([mapView.x, mapView.y])

  return (
    <section
      data-catalog-section="location"
      aria-labelledby={HEADING_ID}
      className="flex flex-col gap-8"
    >
      <PropertySectionHeading
        id={HEADING_ID}
        eyebrow={TEXTS.eyebrow}
        title={TEXTS.title}
        accent={TEXTS.accent}
      />
      <figure className="flex flex-col gap-4">
        <GtaMap
          positions={[[mapView.x, mapView.y]]}
          zoom={mapView.zoom}
          wheelZoom="modifier"
          controls
          label={TEXTS.map}
          className="h-72 overflow-hidden rounded-lg border border-lux-cream/18 sm:h-96 lg:h-[420px]"
        />
        {address && (
          <figcaption className="flex items-center gap-2.5 font-lux-body text-[13.5px] text-lux-text-soft">
            <MapPin
              aria-hidden
              className="size-4 shrink-0 text-lux-gold-soft"
            />
            {address}
          </figcaption>
        )}
      </figure>
    </section>
  )
}
