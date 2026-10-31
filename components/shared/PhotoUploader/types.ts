// Une photo de la liste : ce que le composant montre et ce qu'il rend à son parent. Le parent y garde ce
// qu'il veut de plus (`id` d'un média, `name`, `url` d'aperçu) : le composant ne lit que ces trois champs.
export type PhotoItem = {
  id: string
  name?: string
  url?: string
}

// Pourquoi un fichier a été refusé.
export type PhotoRejectionReason =
  "type" | "size" | "count" | "duplicate" | "other"

export type PhotoRejection = {
  fileName: string
  reason: PhotoRejectionReason
}

// Le nombre de photos d'une page de la galerie : un nombre fixe, ou un nombre par taille d'écran
// (`base` sous `sm`, `sm` à partir de `sm`, le seuil de Tailwind).
export type PhotoPageSize = number | { base: number; sm: number }

// Ce qu'une photo doit respecter pour être acceptée.
export type PhotoRules = {
  // Types MIME acceptés (« image/jpeg »).
  accept: readonly string[]
  // Octets.
  maxFileSize: number
  // Nombre de photos de la liste, toutes confondues.
  maxFiles: number
}

// Les textes de la seule zone de dépôt : `PhotoUploaderLabels` les contient, et l'écran d'une photo unique
// (`PhotoCropperField`) n'a pas besoin des autres. `dropFull` ne sert que quand la liste peut être pleine.
export type PhotoDropzoneLabels = Pick<
  PhotoUploaderLabels,
  "dropTitle" | "dropPaste" | "dropFormats"
> &
  Partial<Pick<PhotoUploaderLabels, "dropFull">>

// Tous les textes du composant : il n'en écrit aucun lui-même (`constants/<entité>.ts` les fournit).
export type PhotoUploaderLabels = {
  dropTitle: string
  dropPaste: string
  dropFormats: string
  // Remplace « coller » quand la liste est pleine.
  dropFull: string
  // Le titre de la galerie (lu par les lecteurs d'écran seulement : le décompte « 6 photos » le remplace
  // à l'écran), son décompte et l'indication du glisser.
  title: string
  count: (count: number) => string
  reorderHint: string
  // Les deux boutons de la pagination, toujours là dès la première photo (grisés selon la page).
  previousPage: string
  nextPage: string
  cover: string
  remove: (name: string) => string
  // Le nom accessible d'une vignette : « Photo 2 sur 6 : salon.jpg ».
  photo: (name: string, position: number, total: number) => string
  // Annoncé aux lecteurs d'écran après un déplacement au clavier.
  moved: (name: string, position: number, total: number) => string
  rejected: Record<PhotoRejectionReason, (fileName: string) => string>
  // « … et 2 autres refus » quand il y en a plus que ceux qu'on liste.
  rejectedMore: (count: number) => string
}

// Les classes que le parent peut poser sur chaque pièce : le composant reste neutre (jetons shadcn par
// défaut), l'habillage du back-office vient de `BO_PHOTOS` (`components/shared/Inputs/bo-field.ts`).
export type PhotoUploaderClassNames = Partial<
  Record<
    | "root"
    | "dropzone"
    | "dropIcon"
    | "dropTitle"
    | "dropPaste"
    | "dropFormats"
    | "rejections"
    | "error"
    | "errorMedia"
    | "errorText"
    | "header"
    | "meta"
    | "pagerButton"
    | "grid"
    | "slot"
    | "tile"
    | "tileCover"
    | "coverPill"
    | "remove",
    string
  >
>
