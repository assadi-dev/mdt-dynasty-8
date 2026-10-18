import type { PropertyStepProps } from "../../../types/property-step"
import { PropertyStepCommercial } from "./property-step-commercial"
import { PropertyStepLocation } from "./property-step-location"
import { PropertyStepPlaceholder } from "./property-step-placeholder"
import { PropertyStepProperty } from "./property-step-property"

// Le contenu de l'étape courante (`step`, à partir de 0). Une étape dont les champs sont construits
// a son composant ici ; les autres montrent un contenu provisoire (`decisions/biens.md`).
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
      return <PropertyStepPlaceholder step={step} />
  }
}
