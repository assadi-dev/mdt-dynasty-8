const DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" })

// « 21 oct. 2026 », dans le fuseau du lecteur : un horodatage, pas une date calendaire.
export const formatClassificationDate = (date: Date) => DATE_FORMAT.format(date)

// « Supprimer ce type de bien ? », « Supprimer 3 types de biens ? » : le titre de la confirmation de
// suppression, pour un élément comme pour plusieurs.
export const toDeleteTitle = (
  count: number,
  texts: { deleteTitle: string; deleteManyTitle: string },
  plural: string
) =>
  count > 1
    ? `${texts.deleteManyTitle} ${count} ${plural} ?`
    : texts.deleteTitle

// Les raisons d'échec d'une action multiple, sans doublon : « Type de bien introuvable. » ne s'écrit
// qu'une fois pour dix types.
export const toFailureReasons = (fail: { reason: string }[]) =>
  [...new Set(fail.map(({ reason }) => reason))].join(" ")
