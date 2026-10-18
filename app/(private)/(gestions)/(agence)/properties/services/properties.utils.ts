import type { SelectFieldOption } from "@/components/shared/Inputs/select-field"

// Une liste de types ou de catégories devient les choix d'une liste déroulante : l'identifiant est
// la valeur, le nom le libellé.
export const toOptions = (items: { id: string; name: string }[]) =>
  items.map<SelectFieldOption>(({ id, name }) => ({ value: id, label: name }))
