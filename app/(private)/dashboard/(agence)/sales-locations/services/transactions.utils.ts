const DATE_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})
const TIME_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  minute: "2-digit",
})

// « 06-10-2026 », dans le fuseau du lecteur : un horodatage, pas une date calendaire. Avec des tirets,
// comme la maquette `QJktN`.
export const formatSaleDate = (date: Date) =>
  DATE_FORMAT.format(date).replaceAll("/", "-")

// « 02:48 »
export const formatSaleTime = (date: Date) => TIME_FORMAT.format(date)

// « Supprimer cette location ou vente ? », « Supprimer 3 locations ou ventes ? »
export const toDeleteTitle = (
  count: number,
  texts: { deleteTitle: string; deleteManyTitle: string; plural: string }
) =>
  count > 1
    ? `${texts.deleteManyTitle} ${count} ${texts.plural} ?`
    : texts.deleteTitle

// Les raisons d'échec d'une action multiple, sans doublon : « Location ou vente introuvable. » ne s'écrit
// qu'une fois pour dix transactions.
export const toFailureReasons = (fail: { reason: string }[]) =>
  [...new Set(fail.map(({ reason }) => reason))].join(" ")

// Un id de la liste de choix vers son nom.
export const toOptions = (items: { id: string; name: string }[]) =>
  items.map(({ id, name }) => ({ value: id, label: name }))
