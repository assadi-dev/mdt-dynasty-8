import { readHttpError } from "@/core/http/http-errors"
import {
  GalleryOptionsSchema,
  ManagedGallerySchema,
  type PublishGalleryDto,
} from "@/features/gallery/dto/schema"

// Les routes de la galerie (`app/api/v1/(gallery)`) : la lecture du back-office, les choix de la page et la
// publication, qui remplace toute la galerie.
const GALLERY_URL = "/api/v1/gallery"
const MANAGE_URL = "/api/v1/gallery/manage"
const OPTIONS_URL = "/api/v1/gallery/options"

// `manage-catalog:read`. Toute la galerie, masquées et hors ligne comprises. `signal` annule la requête quand
// TanStack Query n'en a plus besoin.
export const fetchManagedGalleryApi = async (signal?: AbortSignal) => {
  const response = await fetch(MANAGE_URL, { signal })
  if (!response.ok) throw await readHttpError(response)
  return ManagedGallerySchema.parse(await response.json())
}

// `manage-catalog:read`. Les catégories de biens et les biens en ligne, de A à Z.
export const fetchGalleryOptionsApi = async (signal?: AbortSignal) => {
  const response = await fetch(OPTIONS_URL, { signal })
  if (!response.ok) throw await readHttpError(response)
  return GalleryOptionsSchema.parse(await response.json())
}

// `manage-catalog:update`. La galerie entière, dans l'ordre ; l'API répond avec la galerie enregistrée.
export const publishGalleryApi = async (input: PublishGalleryDto) => {
  const response = await fetch(GALLERY_URL, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  if (!response.ok) throw await readHttpError(response)
  return ManagedGallerySchema.parse(await response.json())
}
