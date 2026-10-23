import type { SelectFieldOption } from "@/components/shared/Inputs/select-field"
import type { GtaPosition } from "@/components/shared/Map/gta-coordinates"
import { PROPERTY } from "@/constants/property"
import {
  PROPERTY_COORDINATE_MAX,
  type Property,
} from "@/features/properties/dto/schema"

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

// « $4 500 » : un prix en dollars, les milliers séparés par une espace. Un prix à 0 est « non concerné » (le
// mode de commercialisation ne le comprend pas) : l'appelant l'écrit autrement, jamais « $0 ».
const PRICE_FORMAT = new Intl.NumberFormat("fr-FR")
export const formatPrice = (amount: number) =>
  `${PROPERTY.form.currency}${PRICE_FORMAT.format(amount)}`

// Le secteur d'un bien, lu dans son adresse : ce qui suit la dernière virgule
// (« 4 Vespucci Boulevard, Del Perro » → « Del Perro »). Sans virgule, l'adresse entière : une
// adresse tapée à la main s'affiche dans l'aperçu telle quelle.
export function toSector(address: string) {
  const comma = address.lastIndexOf(",")
  return (comma === -1 ? address : address.slice(comma + 1)).trim()
}

// Une coordonnée s'affiche et se saisit comme le jeu la donne : point décimal, sans séparateur de
// milliers (« -1265.42 »), quelle que soit la langue du navigateur. Un « -1265.42 » copié du jeu se
// colle tel quel ; une virgule tapée au clavier français devient un point (`acceptDecimalComma` du
// champ).
// **Aucune option d'arrondi** (`maximumFractionDigits`…) : Base UI appliquerait alors l'arrondi à la
// valeur du formulaire dès que le champ perd le focus. Sans elles, l'affichage s'arrête à trois
// décimales (le défaut d'`Intl`) mais la valeur gardée reste entière, comme la carte l'a rendue.
export const COORDINATE_LOCALE = "en-US"
export const COORDINATE_FORMAT = {
  useGrouping: false,
} satisfies Intl.NumberFormatOptions

const isOnMap = (value: number | null | undefined): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  Math.abs(value) <= PROPERTY_COORDINATE_MAX

// Le repère d'un bien sur la carte : aucun tant que les deux coordonnées ne sont pas saisies (et sur
// la carte).
export function toMapPositions(
  x: number | null | undefined,
  y: number | null | undefined
): GtaPosition[] {
  return isOnMap(x) && isOnMap(y) ? [[x, y]] : []
}

// Des photos n'ont pas pu être envoyées : le bien n'est pas créé. `message` dit combien (« 2 photos sur 5 n'ont
// pas pu être envoyées. ») ; `reasons`, les raisons distinctes à y ajouter, une par cause (jamais répétée).
export class PhotosUploadError extends Error {
  readonly reasons: string[]

  constructor(failures: string[], total: number) {
    super(PROPERTY.photosUpload.failed(failures.length, total))
    this.name = "PhotosUploadError"
    this.reasons = [...new Set(failures)]
  }

  // Le texte du toast sous son titre : le compte, puis les raisons.
  get description() {
    return [this.message, ...this.reasons].join(" ")
  }
}

// « Supprimer ce bien ? », « Supprimer 3 biens ? »
export const toDeleteTitle = (count: number) =>
  count > 1
    ? `${PROPERTY.dialog.deleteManyTitle} ${count} biens ?`
    : PROPERTY.dialog.deleteTitle

// Une page de la liste telle que TanStack Query la garde : `{ items }` (le tableau) ou, pour la vue cartes,
// `{ pages: [{ items }] }` (défilement infini). Rend la même forme, le bien `property` remplaçant celui de
// même id : l'interrupteur affiche la nouvelle valeur sans attendre le rechargement de la liste.
export function replaceCachedProperty(
  data: unknown,
  property: Property
): unknown {
  if (typeof data !== "object" || data === null) return data
  const replaceIn = (items: Property[]) =>
    items.map((item) => (item.id === property.id ? property : item))

  if ("items" in data && Array.isArray(data.items)) {
    return { ...data, items: replaceIn(data.items as Property[]) }
  }
  if ("pages" in data && Array.isArray(data.pages)) {
    return {
      ...data,
      pages: data.pages.map((page) => replaceCachedProperty(page, property)),
    }
  }
  return data
}
