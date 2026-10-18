"use client"

import { Maximize2Icon } from "lucide-react"
import { useEffect } from "react"
import { Controller, type Control } from "react-hook-form"

import type {
  GtaPosition,
  GtaViewport,
} from "@/components/shared/Map/gta-coordinates"
import { GtaMap } from "@/components/shared/Map/gta-map"
import { GtaMapButton } from "@/components/shared/Map/gta-map-button"
import { PROPERTY } from "@/constants/property"
import {
  roundCoordinate,
  type CreatePropertyDto,
  type PropertyMapView,
} from "@/features/properties/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { useAddressAutofill } from "../../../hooks/use-address-autofill"
import { toMapPositions } from "../../../services/properties.utils"
import { PropertyLocationModal } from "../../modal/property-location-modal"

// L'aperçu de carte (688 × 260 dans la maquette ; carrée sur mobile, toute la hauteur libre à partir
// de `md`) : le repère suit les coordonnées saisies au-dessus, et un clic l'y pose (arrondi à deux
// décimales). On la fait glisser, on zoome (`+` / `−`, pincement) et l'on recentre sur le repère (en
// bas à droite) ; la molette seule fait défiler la page, avec Ctrl ou ⌘ elle zoome (une étiquette
// le dit, à partir de la tablette). L'icône en haut à droite ouvre la fenêtre « Coordonnées GPS »,
// plus grande. La vue (centre et zoom) s'enregistre avec le bien : le catalogue l'affiche telle
// quelle, et l'éditeur la reprend en modification.
function LocationMap({
  position,
  onSave,
  viewport,
  onViewChange,
}: {
  position: GtaPosition | null
  onSave: (position: GtaPosition) => void
  viewport?: GtaViewport
  onViewChange: (viewport: GtaViewport) => void
}) {
  const modal = useModalController()

  // Un clic à côté ne ferme pas la fenêtre : le repère posé ne se perd pas sur un faux clic.
  const openMap = () =>
    modal.open({
      components: (
        <PropertyLocationModal initialPosition={position} onSave={onSave} />
      ),
      size: "lg",
      // 680 px (maquette). Le décalage qui centre la fenêtre est arrondi au pixel : sur un demi-pixel
      // (hauteur impaire), Leaflet laisserait un joint d'un pixel entre deux tuiles de la carte.
      contentClassName: "sm:max-w-[680px] -translate-y-[round(50%,1px)]",
      disablePointerDismissal: true,
    })

  return (
    // Sur mobile, carrée (1:1, demande du 18/10/2026) ; à partir de `md`, toute la hauteur
    // que l'étape lui laisse, et au moins les 260 px de la maquette.
    <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-lux-cream/12 md:aspect-auto md:min-h-65 md:flex-1">
      <GtaMap
        positions={position ? [position] : []}
        wheelZoom="modifier"
        onSelect={([x, y]) => onSave([roundCoordinate(x), roundCoordinate(y)])}
        viewport={viewport}
        onViewChange={onViewChange}
        controls
        controlsPosition="bottom"
        label={PROPERTY.form.mapPreview}
        className="size-full rounded-none"
      />
      <GtaMapButton
        label={PROPERTY.form.openMap}
        aria-haspopup="dialog"
        onClick={openMap}
        className="absolute top-3 right-3 z-10 [&_svg]:size-3.5 [&_svg]:text-lux-gold"
      >
        <Maximize2Icon aria-hidden="true" />
      </GtaMapButton>
    </div>
  )
}

// L'aperçu, et l'adresse proposée d'après la position (`useAddressAutofill`) : un point choisi sur
// la carte (clic sur l'aperçu, « Valider la position » dans la fenêtre) la remplace.
function LocationMapWithAddress({
  position,
  address,
  onAddressChange,
  onPositionChange,
  ...view
}: {
  position: GtaPosition | null
  address: string
  onAddressChange: (address: string) => void
  onPositionChange: (position: GtaPosition) => void
  viewport?: GtaViewport
  onViewChange: (viewport: GtaViewport) => void
}) {
  const fillFromMap = useAddressAutofill({
    position,
    address,
    onFill: onAddressChange,
  })

  return (
    <LocationMap
      {...view}
      position={position}
      onSave={(next) => {
        onPositionChange(next)
        fillFromMap(next)
      }}
    />
  )
}

// La vue enregistrée (`mapView` du formulaire) et celle de la carte.
const toViewport = (view: PropertyMapView | null | undefined) =>
  view ? { center: [view.x, view.y] as const, zoom: view.zoom } : undefined

const toMapView = ({ center: [x, y], zoom }: GtaViewport): PropertyMapView => ({
  x: roundCoordinate(x),
  y: roundCoordinate(y),
  zoom,
})

// Sans coordonnées, il n'y a pas de repère à montrer dans le catalogue : la vue enregistrée est
// retirée (elle reviendra, avec le centrage de départ, dès que les deux coordonnées sont là).
function ClearViewWithoutPosition({
  position,
  hasView,
  onClear,
}: {
  position: GtaPosition | null
  hasView: boolean
  onClear: () => void
}) {
  useEffect(() => {
    if (!position && hasView) onClear()
  }, [position, hasView, onClear])
  return null
}

// Branché sur les champs `x`, `y`, `address` et `mapView` du formulaire par des `Controller` (le `ref`
// de `useController` ferait râler la règle `react-hooks/refs`, comme pour la description). La
// position choisie sur la carte remplit les deux coordonnées et l'adresse. La vue de la carte
// (`mapView` : centre et zoom) s'enregistre dès qu'il y a un repère : le centrage de départ, chaque
// déplacement, zoom ou « Centrer sur le repère » — le catalogue l'affiche telle quelle.
export function PropertyLocationPreview({
  control,
}: {
  control: Control<CreatePropertyDto>
}) {
  return (
    <Controller
      control={control}
      name="x"
      render={({ field: x }) => (
        <Controller
          control={control}
          name="y"
          render={({ field: y }) => {
            const position = toMapPositions(x.value, y.value)[0] ?? null
            return (
              <Controller
                control={control}
                name="address"
                render={({ field: address }) => (
                  <Controller
                    control={control}
                    name="mapView"
                    render={({ field: mapView }) => (
                      <>
                        <ClearViewWithoutPosition
                          position={position}
                          hasView={!!mapView.value}
                          onClear={() => mapView.onChange(null)}
                        />
                        <LocationMapWithAddress
                          position={position}
                          address={address.value ?? ""}
                          onAddressChange={address.onChange}
                          onPositionChange={([nextX, nextY]) => {
                            x.onChange(nextX)
                            y.onChange(nextY)
                          }}
                          viewport={toViewport(mapView.value)}
                          onViewChange={(next) => {
                            if (!position) return
                            const view = toMapView(next)
                            const { value } = mapView
                            const same =
                              value?.x === view.x &&
                              value.y === view.y &&
                              value.zoom === view.zoom
                            if (!same) mapView.onChange(view)
                          }}
                        />
                      </>
                    )}
                  />
                )}
              />
            )
          }}
        />
      )}
    />
  )
}
