import { z } from "zod"

export const PROPERTY_NAME_MAX_LENGTH = 100
export const PROPERTY_ADDRESS_MAX_LENGTH = 150
export const PROPERTY_DESCRIPTION_MAX_LENGTH = 2000
// Prix maximal en dollars : borne la colonne `integer` de la future table.
export const PROPERTY_PRICE_MAX = 2_000_000_000

// Bien tel qu'il circule dans l'app. Seuls les DTO d'entrée existent pour l'instant : la table,
// les repositories et le service viennent après l'éditeur (cf. `decisions/biens.md`). Comme pour
// un client, ce qui manque en base revient vide (`""`) : l'UI n'a pas de `null` à gérer. Les
// dates arrivent en texte ISO quand le front lit l'API : `coerce` les relit en `Date`.
export const PropertySchema = z.object({
  id: z.string(),
  name: z.string(),
  // Un type de bien (`property_types`), obligatoire.
  typeId: z.string(),
  // Une catégorie de bien (`property_categories`), facultative : `""` = aucune.
  categoryId: z.string(),
  address: z.string(),
  description: z.string(),
  // En dollars, entier.
  price: z.number().int().nonnegative(),
  // Faux : le bien reste dans le back-office, il n'est pas dans le catalogue public.
  isPublished: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
})

export type Property = z.infer<typeof PropertySchema>

export const propertyIdSchema = z.string().trim().min(1, "Bien introuvable.")

function textField(missing: string, max: number) {
  return z
    .string()
    .trim()
    .min(1, missing)
    .max(max, `Trop long (${max} caractères au plus).`)
}

const PRICE_INVALID = "Saisissez un prix valide."

// Le prix se saisit dans un champ texte : le champ accepte le nombre comme son écriture en texte
// (« 250000 ») et refuse le reste, un champ vide compris. Chaque schéma interne porte le message
// français : le resolver de React Hook Form remonte l'erreur imbriquée d'une union, pas celle de
// l'union (`integerParam` ne suffit pas ici, il laisserait l'anglais de Zod sous le champ).
const priceField = z
  .union(
    [
      z.number(PRICE_INVALID),
      z.string(PRICE_INVALID).trim().min(1, PRICE_INVALID).transform(Number),
    ],
    PRICE_INVALID
  )
  .pipe(
    z
      .number(PRICE_INVALID)
      .int(PRICE_INVALID)
      .min(0, "Le prix ne peut pas être négatif.")
      .max(PROPERTY_PRICE_MAX, "Prix trop élevé.")
  )

// Sans valeurs par défaut : `updatePropertySchema` en dérive, et un défaut y écraserait en base
// un champ que l'appelant n'a pas envoyé.
const propertyFields = {
  name: textField("Saisissez le nom du bien.", PROPERTY_NAME_MAX_LENGTH),
  typeId: z.string().trim().min(1, "Choisissez un type de bien."),
  categoryId: z.string().trim(),
  address: textField(
    "Saisissez l'adresse du bien.",
    PROPERTY_ADDRESS_MAX_LENGTH
  ),
  description: z
    .string()
    .trim()
    .max(
      PROPERTY_DESCRIPTION_MAX_LENGTH,
      `Trop long (${PROPERTY_DESCRIPTION_MAX_LENGTH} caractères au plus).`
    ),
  price: priceField,
  isPublished: z.boolean(),
}

// Le formulaire de l'éditeur reprend ce schéma. La catégorie, la description et la publication
// peuvent manquer ; `CreatePropertyDto` est ce que l'appelant fournit (le prix peut être du
// texte), la valeur validée a toujours tous les champs.
export const createPropertySchema = z.object({
  ...propertyFields,
  categoryId: propertyFields.categoryId.default(""),
  description: propertyFields.description.default(""),
  isPublished: propertyFields.isPublished.default(false),
})

export type CreatePropertyDto = z.input<typeof createPropertySchema>
// La valeur validée : prix en nombre, tous les champs présents.
export type CreateProperty = z.infer<typeof createPropertySchema>

// Modification partielle : seuls les champs envoyés changent. Au moins un est exigé.
export const updatePropertySchema = z
  .object(propertyFields)
  .partial()
  .refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    "Aucune modification à enregistrer."
  )

export type UpdatePropertyDto = z.input<typeof updatePropertySchema>
export type UpdateProperty = z.infer<typeof updatePropertySchema>
