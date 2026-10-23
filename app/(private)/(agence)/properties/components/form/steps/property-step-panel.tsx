import type { PropertyStepProps } from "../../../types/property-step"
import { PropertyStepCommercial } from "./property-step-commercial"
import { PropertyStepLocation } from "./property-step-location"
import { PropertyStepPhotos } from "./property-step-photos"
import { PropertyStepProperty } from "./property-step-property"

// Le contenu de l'étape courante (`step`, à partir de 0) : un composant par étape.
export function PropertyStepPanel({
  step,
  ...props
}: PropertyStepProps & { step: number }) {
  switch (step) {
    case 0:
      return <PropertyStepProperty {...props} />
    case 1:
      return <PropertyStepLocation {...props} />
    case 2:
      return <PropertyStepCommercial {...props} />
    default:
      return <PropertyStepPhotos {...props} />
  }
}
