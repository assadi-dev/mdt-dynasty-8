"use client"

import dynamic from "next/dynamic"

import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

import type { GtaPosition, GtaViewport } from "./gta-coordinates"

// Carte de Los Santos (tuiles « atlas ») avec un repère par position du jeu. Un seul composant
// pour l'aperçu de l'éditeur de bien, sa fenêtre « Coordonnées GPS » et la section Localisation
// de la fiche du catalogue.
//
//   <GtaMap positions={[[-1265.42, -812.77]]} className="h-65" />
//
// - `positions` : les repères, chacun `[x, y]` en coordonnées du jeu. Vide : la vue d'ensemble ;
//   un seul : centré dessus (`zoom`) ; plusieurs : cadrés tous ensemble. La vue suit leurs
//   changements (un repère seul qui bouge sans sortir du cadre ne la déplace pas).
// - `interactive` : `false` fige la carte (ni glisser ni zoomer), pour un aperçu dans une page qui
//   défile.
// - `wheelZoom` : `"modifier"` ne zoome à la molette qu'avec Ctrl ou ⌘ (une carte dans une page qui
//   défile : la molette seule fait défiler la page), et une étiquette le dit selon l'appareil (Mac,
//   Windows, tactile), à partir de la largeur tablette ; `false` : jamais à la molette.
// - `onSelect` : un clic sur la carte renvoie la position du jeu `[x, y]` du point (non arrondie) ;
//   c'est à l'appelant de déplacer le repère (`positions`).
// - `viewport` : la vue de départ (centre, zoom) à la place de celle des repères — une vue enregistrée
//   se réaffiche telle quelle ; `onViewChange` : la vue au montage, puis après chaque déplacement,
//   zoom ou centrage (pour l'enregistrer).
// - `controls` : les boutons `+`, `−` et « Centrer sur le repère » (grisé sans repère), en haut à droite
//   ou en bas (`controlsPosition`).
// - `streets` : les noms des rues, à partir du zoom 3 (par défaut ; `false` pour une carte nue).
// - la taille vient de `className` (hauteur obligatoire : Leaflet remplit son conteneur).
//
// Leaflet a besoin de `window` : la carte n'est chargée que dans le navigateur, un squelette tient
// sa place en attendant.

const GtaMapView = dynamic(
  () => import("./gta-map-view").then((module) => module.GtaMapView),
  { ssr: false, loading: () => <Skeleton className="size-full rounded-none" /> }
)

export type GtaMapProps = {
  positions: readonly GtaPosition[]
  zoom?: number
  interactive?: boolean
  wheelZoom?: boolean | "modifier"
  onSelect?: (position: GtaPosition) => void
  viewport?: GtaViewport
  onViewChange?: (viewport: GtaViewport) => void
  controls?: boolean
  controlsPosition?: "top" | "bottom"
  streets?: boolean
  className?: string
  // Nom accessible de la carte (une image pour un lecteur d'écran).
  label?: string
}

export function GtaMap({
  positions,
  zoom,
  interactive = true,
  wheelZoom,
  onSelect,
  viewport,
  onViewChange,
  controls,
  controlsPosition,
  streets,
  className,
  label,
}: GtaMapProps) {
  return (
    <div
      // Figée, la carte n'est qu'une image ; sinon une zone qu'on manipule (Leaflet la rend
      // focalisable et la pilote au clavier).
      role={interactive ? "region" : "img"}
      aria-label={label}
      // `isolate` : les calques de Leaflet (z-index jusqu'à 1000) restent sous la barre du haut et
      // les fenêtres. Le fond reprend l'océan du bord des tuiles : au-delà de la carte, la mer
      // continue ; il s'arrête à l'intérieur d'une bordure (`bg-clip-padding`), sinon une bordure
      // translucide se teinterait de bleu.
      className={cn(
        "relative isolate overflow-hidden rounded-xl bg-[#0fa8d2] bg-clip-padding",
        className
      )}
    >
      <GtaMapView
        positions={positions}
        zoom={zoom}
        interactive={interactive}
        wheelZoom={wheelZoom}
        onSelect={onSelect}
        viewport={viewport}
        onViewChange={onViewChange}
        controls={controls}
        controlsPosition={controlsPosition}
        streets={streets}
      />
    </div>
  )
}
