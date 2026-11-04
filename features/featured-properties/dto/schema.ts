import { z } from "zod"

import { PROPERTY_CHEST_TYPES } from "@/features/properties/dto/schema"

// La section « Nos Biens d'Exception » du catalogue public montre au plus cinq biens
// (maquette `M7QSV4`, `maquette/decisions/bo-biens-exception.md`).
export const FEATURED_PROPERTIES_MAX = 5

// Un bien d'exception **tel que le catalogue public le lit** : une projection publique d'un bien en
// ligne. Ni prix, ni coordonnées, ni état interne du bien : ce que la section affiche, et rien de
// plus (la route est ouverte à tout visiteur, comme `GET /api/v1/decorators`).
//
// - `tagline` : l'accroche du bien (50 caractères au plus), le texte de la grande carte ;
// - `address` : l'adresse du bien, dont la grande carte n'affiche que le secteur (`toSector`) ;
// - `chestType` / `chestCapacity` : la pastille « Coffre 350 kg » (masquée sans coffre) ;
// - `coverUrl` : l'adresse de la couverture (`/api/v1/media?key=`), `null` sans photo.
export const FeaturedPropertySchema = z.object({
  id: z.string(),
  name: z.string(),
  tagline: z.string(),
  address: z.string(),
  isFurnished: z.boolean(),
  chestType: z.enum(PROPERTY_CHEST_TYPES),
  chestCapacity: z.number().int().min(0),
  coverUrl: z.string().nullable(),
})

export type FeaturedProperty = z.infer<typeof FeaturedPropertySchema>

// La réponse de `GET /api/v1/featured-properties` : **une liste ordonnée, pas une page**. L'ordre est
// celui du back-office : le premier est la grande carte, les 2ᵉ et 3ᵉ forment la colonne de gauche, les
// 4ᵉ et 5ᵉ celle de droite.
export const FeaturedPropertiesSchema = z
  .array(FeaturedPropertySchema)
  .max(FEATURED_PROPERTIES_MAX)

export type FeaturedProperties = z.infer<typeof FeaturedPropertiesSchema>
