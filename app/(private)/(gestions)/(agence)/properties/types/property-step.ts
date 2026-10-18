import type { Control } from "react-hook-form"

import type { SelectFieldOption } from "@/components/shared/Inputs/select-field"
import type { CreatePropertyDto } from "@/features/properties/dto/schema"

// Les quatre étapes de l'éditeur de bien (maquette « BO Ajouter un bien V4 »), dans l'ordre. `fields`
// sont les champs du formulaire que l'étape porte : « Continuer » ne valide que ceux de l'étape
// courante, et la liste « Avant publication » coche une étape quand aucun d'eux n'est en erreur.
export const PROPERTY_STEP_IDS = [
  "property",
  "location",
  "commercial",
  "photos",
] as const

export type PropertyStepId = (typeof PROPERTY_STEP_IDS)[number]

export type PropertyStep = {
  id: PropertyStepId
  fields: readonly (keyof CreatePropertyDto)[]
}

export const PROPERTY_STEPS = [
  {
    id: "property",
    fields: [
      "name",
      "typeId",
      "summary",
      "isFurnished",
      "storageType",
      "storageCapacity",
      "description",
    ],
  },
  { id: "location", fields: ["address", "x", "y"] },
  {
    id: "commercial",
    fields: ["commercialMode", "rentalPrice", "sellingPrice", "isAvailable"],
  },
  { id: "photos", fields: ["photos"] },
] as const satisfies readonly PropertyStep[]

export const PROPERTY_STEP_COUNT = PROPERTY_STEPS.length
export const LAST_PROPERTY_STEP = PROPERTY_STEP_COUNT - 1

// Ce que `PropertyForm` donne à chaque étape : le formulaire (un seul pour les quatre étapes) et la
// liste des types de propriété, que l'étape 1 propose et que l'aperçu nomme.
export type PropertyStepProps = {
  control: Control<CreatePropertyDto>
  typeOptions: SelectFieldOption[]
  isTypesPending: boolean
  isTypesError: boolean
  onRetryTypes: () => void
}
