"use client"

import { Maximize2Icon } from "lucide-react"
import { Controller, type Control } from "react-hook-form"

import type { GtaPosition } from "@/components/shared/Map/gta-coordinates"
import { GtaMap } from "@/components/shared/Map/gta-map"
import { GtaMapButton } from "@/components/shared/Map/gta-map-button"
import { PROPERTY } from "@/constants/property"
import {
  roundCoordinate,
  type CreatePropertyDto,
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
// plus grande.
function LocationMap({
  position,
  onSave,
}: {
  position: GtaPosition | null
  onSave: (position: GtaPosition) => void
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
}: {
  position: GtaPosition | null
  address: string
  onAddressChange: (address: string) => void
  onPositionChange: (position: GtaPosition) => void
}) {
  const fillFromMap = useAddressAutofill({
    position,
    address,
    onFill: onAddressChange,
  })

  return (
    <LocationMap
      position={position}
      onSave={(next) => {
        onPositionChange(next)
        fillFromMap(next)
      }}
    />
  )
}

// Branché sur les champs `x`, `y` et `address` du formulaire par des `Controller` (le `ref` de
// `useController` ferait râler la règle `react-hooks/refs`, comme pour la description). La position
// choisie sur la carte remplit les deux coordonnées et l'adresse.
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
                  <LocationMapWithAddress
                    position={position}
                    address={address.value ?? ""}
                    onAddressChange={address.onChange}
                    onPositionChange={([nextX, nextY]) => {
                      x.onChange(nextX)
                      y.onChange(nextY)
                    }}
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
