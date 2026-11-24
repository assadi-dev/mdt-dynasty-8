import { z } from "zod"

// Vider la base : la confirmation est le **nom de la base connectée** (`select current_database()`), que l'appelant doit retaper. Un script
// ou un outil branché sur le mauvais serveur (la production, une autre base) ne vide donc rien par erreur : la réponse refusée dit sur quelle
// base il est, et il décide en connaissance de cause.
export const clearDatabaseSchema = z.object({
  confirm: z
    .string("La confirmation est obligatoire.")
    .trim()
    .min(1, "La confirmation est obligatoire."),
})

export type ClearDatabaseDto = z.input<typeof clearDatabaseSchema>

// Les deux modes de vidage. `all` : toutes les données, sauf les comptes système et les réglages. `catalog` : pareil, mais **le catalogue reste**
// (les biens avec leurs photos, la galerie et les biens d'exception) : on repart de zéro sur les clients, les locations et ventes, les
// employés et les décorateurs sans refaire les biens (leurs photos pèsent des dizaines de Mo). Le journal d'audit est vidé dans les deux.
export const TRUNCATE_SCOPES = ["all", "catalog"] as const
export type TruncateScope = (typeof TRUNCATE_SCOPES)[number]

// Ce qu'un vidage ferait, lu avant de confirmer : la base connectée et les comptes que le vidage garde (rôle système) ou supprime (tous les autres).
export const DatabaseInfoSchema = z.object({
  name: z.string(),
  systemAccounts: z.number().int().min(0),
  otherAccounts: z.number().int().min(0),
})

export type DatabaseInfo = z.infer<typeof DatabaseInfoSchema>

// Ce que le vidage a fait : les tables vidées en entier, ce qui reste (les comptes système et leurs fiches) et ce qui a été supprimé là où seule une
// partie part (comptes, fiches d'employés, médias). Les fichiers du stockage S3 ne sont pas touchés : les médias supprimés y restent orphelins.
export const ClearDatabaseResultSchema = z.object({
  database: z.string(),
  scope: z.enum(TRUNCATE_SCOPES),
  truncated: z.array(z.string()),
  kept: z.object({
    accounts: z.number().int().min(0),
    employees: z.number().int().min(0),
    properties: z.number().int().min(0),
  }),
  removed: z.object({
    accounts: z.number().int().min(0),
    employees: z.number().int().min(0),
    medias: z.number().int().min(0),
  }),
})

export type ClearDatabaseResult = z.infer<typeof ClearDatabaseResultSchema>
