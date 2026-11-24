import { z } from "zod"

import {
  CLIENT_GENDERS,
  CLIENT_SEARCH_MAX_LENGTH,
  CLIENT_SORT_FIELDS,
} from "@/features/clients/dto/schema"

// Une page d'outil tient dans le contexte du modèle : 10 éléments par défaut, 50 au plus (l'API en accepte 100).
export const MCP_PAGE_SIZE_DEFAULT = 10
export const MCP_PAGE_SIZE_MAX = 50

// Les entrées d'un outil sont décrites **pour le modèle** (`describe`) : ce sont elles qu'il lit pour choisir ses
// paramètres. Schémas plats, volontairement distincts de ceux des features (`listClientsSchema` accepte aussi du texte
// de query string, ce qu'un modèle n'envoie pas) ; le service de la feature revalide de toute façon.
const paginationFields = {
  page: z
    .number()
    .int()
    .min(1)
    .optional()
    .describe("Numéro de la page, à partir de 1 (défaut 1)."),
  pageSize: z
    .number()
    .int()
    .min(1)
    .max(MCP_PAGE_SIZE_MAX)
    .optional()
    .describe(
      `Éléments par page, ${MCP_PAGE_SIZE_MAX} au plus (défaut ${MCP_PAGE_SIZE_DEFAULT}). Pour tout parcourir, incrémenter \`page\` jusqu'à \`pageCount\`.`
    ),
  orderDirection: z
    .enum(["asc", "desc"])
    .optional()
    .describe("Sens du tri : asc (croissant) ou desc (décroissant, défaut)."),
}

export const mcpListClientsInputSchema = z.object({
  search: z
    .string()
    .max(CLIENT_SEARCH_MAX_LENGTH)
    .optional()
    .describe(
      "Mots à retrouver dans le prénom, le nom ou le téléphone du client (tous les mots, quel que soit l'ordre)."
    ),
  gender: z
    .enum(CLIENT_GENDERS)
    .optional()
    .describe(
      "Genre du client : male (homme) ou female (femme). Absent : tous."
    ),
  isDead: z
    .boolean()
    .optional()
    .describe(
      "true : seulement les clients décédés ; false : seulement les vivants. Absent : tous."
    ),
  orderBy: z
    .enum(CLIENT_SORT_FIELDS)
    .optional()
    .describe(
      "Champ de tri : lastName (nom), firstName (prénom), createdAt (création, défaut) ou updatedAt (dernière modification)."
    ),
  ...paginationFields,
})

export type McpListClientsInput = z.infer<typeof mcpListClientsInputSchema>
