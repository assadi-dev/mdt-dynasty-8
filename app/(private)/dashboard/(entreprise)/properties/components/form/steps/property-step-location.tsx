"use client"

import { MapPinIcon } from "lucide-react"

import { BO_FIELD, BO_NUMBER } from "@/components/shared/Inputs/bo-field"
import { InputField } from "@/components/shared/Inputs/input-field"
import { NumberField } from "@/components/shared/Inputs/number-field"
import { PROPERTY } from "@/constants/property"
import {
  PROPERTY_ADDRESS_MAX_LENGTH,
  PROPERTY_COORDINATE_MAX,
} from "@/features/properties/dto/schema"

import {
  COORDINATE_FORMAT,
  COORDINATE_LOCALE,
} from "../../../services/properties.utils"
import type { PropertyStepProps } from "../../../types/property-step"
import { PropertyLocationPreview } from "./property-location-preview"

const COORDINATE_PROPS = {
  min: -PROPERTY_COORDINATE_MAX,
  max: PROPERTY_COORDINATE_MAX,
  format: COORDINATE_FORMAT,
  locale: COORDINATE_LOCALE,
  acceptDecimalComma: true,
  steppers: true,
  ...BO_NUMBER,
}

// L'étape 2, « Adresse et localisation » (maquette `v1Nxv`, modifiée le 18/10/2026) : l'adresse (facultative) sur
// toute la largeur, dessous les coordonnées X et Y du jeu (facultatives, mais l'une ne va pas sans
// l'autre : chacune revalide l'autre), puis l'aperçu de carte, qui suit la saisie et ouvre la
// fenêtre où l'on pose le repère au clic.
export function PropertyStepLocation({ control }: PropertyStepProps) {
  return (
    // À partir de `md`, la carte du formulaire fait toute la hauteur de la fenêtre (demande du
    // 18/10/2026) : l'étape en prend la hauteur, moins le cadre de la carte (22 px de marge et 1 px
    // de bordure, en haut et en bas), et l'aperçu de carte remplit ce que les champs laissent.
    <div className="flex flex-col gap-4.5 md:h-[calc(100dvh-46px)]">
      <div className="flex flex-col gap-4">
        <InputField
          control={control}
          name="address"
          label={PROPERTY.form.address}
          maxLength={PROPERTY_ADDRESS_MAX_LENGTH}
          autoComplete="off"
          icon={<MapPinIcon className="size-3.75 text-muted-foreground" />}
          {...BO_FIELD}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberField
            control={control}
            name="mapView.x"
            label={PROPERTY.form.coordinateX}
            prefix={PROPERTY.form.axisX}
            deps={["mapView.y"]}
            {...COORDINATE_PROPS}
          />
          <NumberField
            control={control}
            name="mapView.y"
            label={PROPERTY.form.coordinateY}
            prefix={PROPERTY.form.axisY}
            deps={["mapView.x"]}
            {...COORDINATE_PROPS}
          />
        </div>
      </div>

      <PropertyLocationPreview control={control} />
    </div>
  )
}
