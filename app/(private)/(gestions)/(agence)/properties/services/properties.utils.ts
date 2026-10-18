import type { SelectFieldOption } from "@/components/shared/Inputs/select-field"
import { PROPERTY } from "@/constants/property"

import { PROPERTY_STEPS, PROPERTY_STEP_COUNT } from "../types/property-step"

// Une liste de types devient les choix d'une liste déroulante : l'identifiant est la valeur, le
// nom le libellé.
export const toOptions = (items: { id: string; name: string }[]) =>
  items.map<SelectFieldOption>(({ id, name }) => ({ value: id, label: name }))

// Le nom d'une étape (`index` à partir de 0) : « Le bien », « Photos »…
export const toStepLabel = (index: number) =>
  PROPERTY.steps[PROPERTY_STEPS[index].id].label

// « Étape 1 sur 4 — Le bien » : le sous-titre de la topbar.
export const toStepSubtitle = (index: number) =>
  `${PROPERTY.editor.stepOf} ${index + 1} ${PROPERTY.editor.stepOfTotal} ${PROPERTY_STEP_COUNT} — ${toStepLabel(index)}`

// Le secteur d'un bien, lu dans son adresse : ce qui suit la dernière virgule
// (« 4 Vespucci Boulevard, Del Perro » → « Del Perro »). Vide sans virgule.
export function toSector(address: string) {
  const comma = address.lastIndexOf(",")
  return comma === -1 ? "" : address.slice(comma + 1).trim()
}
