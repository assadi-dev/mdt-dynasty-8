import { CLIENT_DOCUMENT } from "@/constants/client-document"
import type { ClientDocument } from "@/features/client-documents/dto/schema"

// « 245 Ko », « 1 240 Ko » : la taille en Ko, comme la maquette. Un fichier de moins de 1 Ko compte pour 1.
export const toDocumentSize = (bytes: number) =>
  `${Math.max(1, Math.round(bytes / 1024)).toLocaleString("fr-FR")} ${CLIENT_DOCUMENT.unit}`

// L'adresse du fichier : la route des médias (`GET /api/v1/media?key=`), qui exige une session. La clé de
// stockage porte des « / » : elle s'encode.
export const toDocumentFileUrl = (key: string) =>
  `/api/v1/media?key=${encodeURIComponent(key)}`

export const isImageDocument = ({
  mimetype,
}: Pick<ClientDocument, "mimetype">) => mimetype.startsWith("image/")

export const isPdfDocument = ({ mimetype }: Pick<ClientDocument, "mimetype">) =>
  mimetype === "application/pdf"

// « PDF », « PNG » : la pastille de format de la carte.
export const toDocumentFormat = ({
  extension,
}: Pick<ClientDocument, "extension">) => extension.toUpperCase()

// Ce qui identifie un fichier choisi : le même fichier déposé deux fois (même nom, type, taille et date de
// modification) n'entre pas deux fois dans la liste.
export const toFileKey = (file: File) =>
  [file.name, file.type, file.size, file.lastModified].join("|")

// Le zoom du lecteur PDF est un **facteur de la largeur de la fenêtre** : 1 = la page occupe la largeur (« Ajuster »),
// 0,5 la réduit de moitié, 3 la triple. Les boutons avancent par pas de 25 %.
export const PDF_ZOOM = { min: 0.5, max: 3, step: 0.25, initial: 1 } as const

// Un zoom reste dans les bornes et à deux décimales : « 1,2500000001 » ne s'affiche ni ne se compare mal.
export const clampPdfZoom = (zoom: number) =>
  Math.min(PDF_ZOOM.max, Math.max(PDF_ZOOM.min, Math.round(zoom * 100) / 100))

// Le pas suivant (+1) ou précédent (−1) : le multiple de 25 % le plus proche dans ce sens, y compris depuis un zoom
// obtenu à la molette ou au pincement (137 % → 150 % ou 125 %, pas 162 %).
export function stepPdfZoom(zoom: number, direction: 1 | -1) {
  const steps = zoom / PDF_ZOOM.step
  const next =
    direction === 1 ? Math.floor(steps + 1e-9) + 1 : Math.ceil(steps - 1e-9) - 1
  return clampPdfZoom(next * PDF_ZOOM.step)
}

// Une page se dessine dans un canevas de largeur × hauteur × (rapport de pixels)² points : à 300 % sur un écran
// Retina, une page A4 pèserait des centaines de Mo. Au-delà de ce nombre de pixels, on baisse la netteté (jamais
// en dessous de 1) plutôt que de planter l'onglet.
const PDF_MAX_CANVAS_PIXELS = 16_000_000

export function toPdfPixelRatio(
  width: number,
  height: number,
  deviceRatio: number
) {
  if (width <= 0 || height <= 0) return Math.max(1, deviceRatio)
  const allowed = Math.sqrt(PDF_MAX_CANVAS_PIXELS / (width * height))
  return Math.max(1, Math.min(deviceRatio, allowed))
}
