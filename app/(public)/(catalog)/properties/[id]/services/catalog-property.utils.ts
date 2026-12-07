import { CATALOG } from "@/constants/catalog"
import { SEO_DESCRIPTION_MAX_LENGTH } from "@/core/page-and-routes"
import type { CatalogPropertyDetail } from "@/features/properties/dto/schema"
import { markdownToPlainText } from "@/lib/tiptap"

// Coupe au dernier mot entier qui tient en `max` caractères, points de suspension compris.
function truncateAtWord(text: string, max: number): string {
  if (text.length <= max) return text
  const head = text.slice(0, max)
  const end = head.lastIndexOf(" ")
  const cut = end > 0 ? head.slice(0, end) : head.slice(0, max - 1)
  return `${cut.replace(/[\s,;:.—-]+$/, "")}…`
}

const CAPACITY_FORMAT = new Intl.NumberFormat("fr-FR")

// Les parties non vides, sur une ligne (retours à la ligne et espaces fines compris), séparées par un tiret.
const joinParts = (parts: string[]) =>
  parts
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(" — ")

type SeoProperty = Pick<
  CatalogPropertyDetail,
  | "name"
  | "tagline"
  | "description"
  | "status"
  | "prices"
  | "storage"
  | "isFurnished"
>

// La description d'une fiche pour les moteurs de recherche et les cartes de partage : ce qui est propre au bien (son
// accroche, puis le début de son texte, sans mise en forme ; à défaut son nom), puis l'agence et le serveur, toujours
// entiers. Quand la place reste, des faits déjà écrits sur la fiche la complètent (beaucoup de biens n'ont pas de texte) ;
// ils n'apparaissent qu'entiers, et un bien indisponible ne s'annonce pas « à louer ».
// Serveur seulement : `lib/tiptap` charge l'éditeur pour lire le Markdown.
export function toPropertySeoDescription({
  name,
  tagline,
  description,
  status,
  prices,
  storage,
  isFurnished,
}: SeoProperty): string {
  const { suffix, facts } = CATALOG.property.seo
  const room = SEO_DESCRIPTION_MAX_LENGTH - suffix.length
  const own =
    joinParts([tagline, markdownToPlainText(description ?? "")]) || name
  const available = status === "available"
  const completed = joinParts([
    own,
    facts({
      isFurnished,
      rental: available && prices.rental !== null,
      sale: available && prices.sale !== null,
      chestCapacity:
        storage.capacity === null
          ? null
          : CAPACITY_FORMAT.format(storage.capacity),
    }),
  ])
  const text = completed.length <= room ? completed : truncateAtWord(own, room)
  return `${text}${suffix}`
}
