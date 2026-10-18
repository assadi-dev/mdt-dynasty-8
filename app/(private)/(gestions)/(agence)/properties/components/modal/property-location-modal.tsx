"use client"

import { CheckIcon, InfoIcon } from "lucide-react"
import { useId, useState, type FormEvent } from "react"

import { BO_NUMBER } from "@/components/shared/Inputs/bo-field"
import { FieldLabel } from "@/components/shared/Inputs/field-label"
import { NumberInput } from "@/components/shared/Inputs/number-input"
import type { GtaPosition } from "@/components/shared/Map/gta-coordinates"
import { GtaMap } from "@/components/shared/Map/gta-map"
import { FormModalContent } from "@/components/shared/Modals/form-modal-content"
import { Button } from "@/components/ui/button"
import { MODAL } from "@/constants/modal"
import { PROPERTY } from "@/constants/property"
import {
  PROPERTY_COORDINATE_MAX,
  roundCoordinate,
} from "@/features/properties/dto/schema"
import { useModalController } from "@/hooks/use-modal-controller"
import { cn } from "@/lib/utils"

import {
  COORDINATE_FORMAT,
  COORDINATE_LOCALE,
  toMapPositions,
} from "../../services/properties.utils"

const TEXT = PROPERTY.form.locationModal

// Un champ de coordonnée de la fenêtre (42 px, lettre de l'axe à gauche, flèches à droite).
function CoordinateInput({
  label,
  axis,
  value,
  onChange,
}: {
  label: string
  axis: string
  value: number | null
  onChange: (value: number | null) => void
}) {
  const id = useId()
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel htmlFor={id} className={BO_NUMBER.labelClassName}>
        {label}
      </FieldLabel>
      <NumberInput
        id={id}
        value={value}
        onValueChange={onChange}
        min={-PROPERTY_COORDINATE_MAX}
        max={PROPERTY_COORDINATE_MAX}
        format={COORDINATE_FORMAT}
        locale={COORDINATE_LOCALE}
        acceptDecimalComma
        prefix={axis}
        steppers
        className={cn(BO_NUMBER.className, "h-10.5")}
        inputClassName={cn(BO_NUMBER.inputClassName, "text-sm")}
        prefixClassName={BO_NUMBER.prefixClassName}
        stepperClassName={BO_NUMBER.stepperClassName}
      />
    </div>
  )
}

// Contenu de la fenêtre « Coordonnées GPS » (maquette `tYGBN`), à passer à
// `useModalController().open()` : la carte (clic = le repère s'y pose, zoom `+` / `−`) et les deux
// coordonnées, que l'on peut aussi saisir à la main ; la carte et les champs restent d'accord.
//
// La position est un brouillon : « Valider la position » la remet à la page (`onSave`, arrondie à deux
// décimales) et ferme la fenêtre ; « Annuler » (ou la croix, Échap) l'abandonne. Valider demande les
// deux coordonnées. À ouvrir avec `disablePointerDismissal` : un faux clic à côté de la carte ne
// perd pas le repère posé.
export function PropertyLocationModal({
  initialPosition,
  onSave,
}: {
  initialPosition: GtaPosition | null
  onSave: (position: GtaPosition) => void
}) {
  const { close } = useModalController()
  const [x, setX] = useState<number | null>(initialPosition?.[0] ?? null)
  const [y, setY] = useState<number | null>(initialPosition?.[1] ?? null)

  function place([nextX, nextY]: GtaPosition) {
    setX(roundCoordinate(nextX))
    setY(roundCoordinate(nextY))
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (x === null || y === null) return
    onSave([roundCoordinate(x), roundCoordinate(y)])
    close()
  }

  return (
    <FormModalContent title={TEXT.title} description={TEXT.description}>
      {/* `noValidate` : le champ numérique de Base UI rend un `<input type="number">` caché dont le
          pas (1, celui des flèches) ferait refuser « 140.87 » par le navigateur. Les bornes sont
          tenues par le champ lui-même. */}
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <GtaMap
          positions={toMapPositions(x, y)}
          onSelect={place}
          controls
          label={TEXT.map}
          // Presque carrée (demande du 18/10/2026), mais jamais au point de faire déborder la fenêtre :
          // le reste de la fenêtre (en-tête, champs, rappel, pied, marges) prend environ 344 px, et
          // 480 sur mobile, où X et Y s'empilent.
          className="aspect-square max-h-[calc(100dvh-480px)] min-h-50 w-full border border-lux-cream/12 sm:max-h-[calc(100dvh-344px)] sm:min-h-75"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <CoordinateInput
            label={PROPERTY.form.coordinateX}
            axis={PROPERTY.form.axisX}
            value={x}
            onChange={setX}
          />
          <CoordinateInput
            label={PROPERTY.form.coordinateY}
            axis={PROPERTY.form.axisY}
            value={y}
            onChange={setY}
          />
        </div>

        <p className="flex items-center gap-1.75 text-[11.5px] leading-3.5 text-lux-muted">
          <InfoIcon aria-hidden="true" className="size-3.25 shrink-0" />
          {TEXT.hint}
        </p>

        {/* Le pied de la maquette : un trait sur toute la largeur, puis les boutons à droite. */}
        <div className="-mx-6 mt-1 -mb-6 flex flex-col-reverse gap-2.5 border-t border-lux-cream/12 px-6 py-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={close}
            className="h-10 rounded-[10px] px-4.5 text-[13px] font-medium"
          >
            {MODAL.button.cancel}
          </Button>
          <Button
            type="submit"
            disabled={x === null || y === null}
            className="h-10 gap-2 rounded-[10px] px-5 text-[13.5px] font-semibold"
          >
            <CheckIcon className="size-4" />
            {TEXT.confirm}
          </Button>
        </div>
      </form>
    </FormModalContent>
  )
}
