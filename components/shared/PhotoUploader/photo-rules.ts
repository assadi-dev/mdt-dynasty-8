import type { PhotoItem, PhotoRejectionReason, PhotoRules } from "./types"

// Les règles du composant, sans React ni Uppy ni Swapy : de petites fonctions pures que les hooks
// assemblent, et que les tests vérifient seules.

const SLOT_PREFIX = "slot-"

// Les emplacements de la galerie sont des positions (« slot-0 », « slot-1 »…) : la liste du parent est
// la seule source de l'ordre, un glissement ne fait qu'échanger deux photos entre deux emplacements.
export function slotId(index: number) {
  return `${SLOT_PREFIX}${index}`
}

function slotIndex(id: string) {
  return Number(id.slice(SLOT_PREFIX.length))
}

// L'ordre des photos après un glissement : Swapy dit, pour chaque emplacement, la photo qu'il porte.
export function orderFromSlots(
  entries: ReadonlyArray<{ slot: string; item: string }>
): string[] {
  return [...entries]
    .sort((a, b) => slotIndex(a.slot) - slotIndex(b.slot))
    .map((entry) => entry.item)
    .filter((id) => id !== "")
}

// Les photos rangées dans l'ordre donné. Une photo que l'ordre oublie reste, à la suite : un ordre
// incomplet ne fait jamais disparaître une photo.
export function arrangeBy<T extends { id: string }>(
  photos: readonly T[],
  order: readonly string[]
): T[] {
  const byId = new Map(photos.map((photo) => [photo.id, photo]))
  const arranged = order.flatMap((id) => {
    const photo = byId.get(id)
    return photo ? [photo] : []
  })
  const placed = new Set(order)
  return [...arranged, ...photos.filter((photo) => !placed.has(photo.id))]
}

// Deux éléments qui échangent leur place. Une position hors liste ne change rien.
export function swapAt<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list]
  const inside = (index: number) => index >= 0 && index < list.length
  if (from === to || !inside(from) || !inside(to)) return next
  ;[next[from], next[to]] = [next[to], next[from]]
  return next
}

// « image/jpeg » est-il accepté ? Un joker (« image/* ») couvre toute la famille.
function isAccepted(type: string, accept: readonly string[]) {
  return accept.some((pattern) =>
    pattern.endsWith("/*")
      ? type.startsWith(pattern.slice(0, -1))
      : type === pattern
  )
}

// La raison d'un refus d'Uppy, dite avec nos mots : Uppy ne donne que son message (en anglais, avec
// des « KB »), alors que l'interface veut « 500 Ko » et le nom du fichier.
export function classifyRejection(
  file: { type: string; size: number | null },
  rules: Pick<PhotoRules, "accept" | "maxFileSize">
): PhotoRejectionReason {
  if (!isAccepted(file.type, rules.accept)) return "type"
  if (file.size !== null && file.size > rules.maxFileSize) return "size"
  return "other"
}

// Parmi des fichiers qu'Uppy a acceptés, ceux que la liste prend encore (de la place, pas déjà là) et
// ceux qu'elle refuse.
export function splitByCapacity<T extends { id: string }>(
  files: readonly T[],
  { knownIds, room }: { knownIds: readonly string[]; room: number }
) {
  const known = new Set(knownIds)
  const accepted: T[] = []
  const duplicates: T[] = []
  const overflow: T[] = []
  for (const file of files) {
    if (known.has(file.id)) duplicates.push(file)
    else if (accepted.length >= room) overflow.push(file)
    else {
      known.add(file.id)
      accepted.push(file)
    }
  }
  return { accepted, duplicates, overflow }
}

// La page (à partir de 0) où se trouve la photo à cette position (à partir de 0).
export function pageOf(index: number, pageSize: number) {
  return Math.floor(Math.max(0, index) / pageSize)
}

// L'ordre de toute la liste une fois celui de la page affiché reposé : Swapy ne voit que la page, le
// reste de la liste ne bouge pas.
export function mergePageOrder(
  ids: readonly string[],
  pageStart: number,
  pageSize: number,
  pageOrder: readonly string[]
): string[] {
  return [
    ...ids.slice(0, pageStart),
    ...pageOrder,
    ...ids.slice(pageStart + pageSize),
  ]
}

// Les ids de `next` qui n'étaient pas dans `previous`, dans l'ordre de `next` : ce qui vient d'arriver.
export function freshIds(
  previous: readonly string[],
  next: readonly string[]
): string[] {
  const known = new Set(previous)
  return next.filter((id) => !known.has(id))
}

// L'aperçu d'une photo qui n'est pas encore envoyée est une adresse locale (`blob:`) : le navigateur la
// garde en mémoire tant qu'on ne la libère pas.
function isLocalUrl(url: string | undefined): url is string {
  return url?.startsWith("blob:") === true
}

export function revokePhotoUrl(photo: PhotoItem | undefined) {
  if (photo && isLocalUrl(photo.url)) URL.revokeObjectURL(photo.url)
}
