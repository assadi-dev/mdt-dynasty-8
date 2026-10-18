import { PROPERTY } from "@/constants/property"

import { toStepLabel } from "../../../services/properties.utils"

// Le contenu d'une étape dont les champs ne sont pas encore construits (`decisions/biens.md` : on
// avance étape par étape). Elle sera remplacée par le vrai contenu, sans toucher au socle
// (stepper, aperçu, barre d'action).
export function PropertyStepPlaceholder({ step }: { step: number }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-1.5 text-center">
      <p className="text-sm font-semibold text-lux-cream">
        {toStepLabel(step)}
      </p>
      <p className="text-[13px] text-lux-muted">{PROPERTY.steps.placeholder}</p>
    </div>
  )
}
