"use client"

import { Maximize2Icon } from "lucide-react"
import { Controller, type Control } from "react-hook-form"

import type { GtaPosition } from "@/components/shared/Map/gta-coordinates"
import { GtaMap } from "@/components/shared/Map/gta-map"
import { PROPERTY } from "@/constants/property"
import type { CreatePropertyDto } from "@/features/properties/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"

import { useAddressAutofill } from "../../../hooks/use-address-autofill"
import { toMapPositions } from "../../../services/properties.utils"
import { PropertyLocationModal } from "../../modal/property-location-modal"

// L'aperçu de carte (688 × 260 dans la maquette ; carrée sur mobile, toute la hauteur libre à partir
// de `md`) : le repère suit les coordonnées saisies au-dessus. La carte est
// figée (la page défile, elle ne doit pas capter la molette) ; « Ouvrir la carte » ouvre la fenêtre
// « Coordonnées GPS », où l'on pose le repère au clic.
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
        interactive={false}
        label={PROPERTY.form.mapPreview}
        className="size-full rounded-none"
      />
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={openMap}
        className="absolute top-3 right-3 z-10 flex items-center gap-2 rounded-[9px] border border-lux-cream/18 bg-lux-ink/85 px-3.5 py-[9px] text-[12.5px] leading-[15px] font-semibold text-lux-cream transition-colors outline-none hover:bg-lux-ink focus-visible:shadow-lux-focus"
      >
        <Maximize2Icon aria-hidden="true" className="size-3.5 text-lux-gold" />
        {PROPERTY.form.openMap}
      </button>
    </div>
  )
}

// Propose l'adresse d'après la position (`useAddressAutofill`) ; n'affiche rien.
function AddressAutofill(props: Parameters<typeof useAddressAutofill>[0]) {
  useAddressAutofill(props)
  return null
}

// Branché sur les champs `x`, `y` et `address` du formulaire par des `Controller` (le `ref` de
// `useController` ferait râler la règle `react-hooks/refs`, comme pour la description). La position
// validée dans la fenêtre remplit les deux coordonnées ; la position, d'où qu'elle vienne, propose
// l'adresse.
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
              <>
                <Controller
                  control={control}
                  name="address"
                  render={({ field: address }) => (
                    <AddressAutofill
                      position={position}
                      address={address.value ?? ""}
                      onFill={address.onChange}
                    />
                  )}
                />
                <LocationMap
                  position={position}
                  onSave={([nextX, nextY]) => {
                    x.onChange(nextX)
                    y.onChange(nextY)
                  }}
                />
              </>
            )
          }}
        />
      )}
    />
  )
}
