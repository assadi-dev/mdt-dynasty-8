import type { AuditDataJson, AuditLogsSqlInsert } from "@/db/schemas"

import type { ListAuditLogsQuery } from "../dto/schema"

// Le journal s'écrit et ne se réécrit jamais : pas de `update`.
export interface IAuditWriteRepository {
  // Une seule requête pour toutes les lignes d'une action (groupée ou non). Lève si la base refuse : c'est le service qui décide
  // quoi en faire (le journal ne fait jamais échouer l'action).
  createMany(data: AuditLogsSqlInsert[]): Promise<void>
}

// Ce que la liste et le détail lisent d'une ligne : la ligne, la fiche de son auteur (jointure gauche : une action sans employé n'a
// pas d'auteur ; une fiche archivée reste lisible), son grade (le rôle du compte, `null` sans compte) et la clé de sa photo.
export type AuditLogBaseRow = {
  id: string
  createdAt: Date
  action: string
  resource: string
  category: string
  targetId: string | null
  targetLabel: string | null
  batchId: string | null
  authorId: string | null
  authorFirstName: string | null
  authorLastName: string | null
  authorPhotoKey: string | null
  authorRole: string | null
  // Une suppression qu'aucune ligne de la même cible n'a suivie, d'une ressource restaurable.
  restorable: boolean
}

// Une ligne de la liste. **`data` n'est pas chargé en entier** (il peut être volumineux, sans limite de longueur) : seulement ce que la
// ligne affiche, lu par un chemin JSON — le contexte, les champs modifiés (leurs clés), le total d'une transaction et, à l'ajout d'une
// transaction, le client et le bien de la saisie (les références figées `input.clientId.label` et `input.propertyId.label` : elles
// donnent « Client : Prénom Nom » aussi aux lignes écrites avant que le contexte porte le client).
export type AuditLogRow = AuditLogBaseRow & {
  context: unknown
  changedFields: string[] | null
  amount: number | null
  inputClient: string | null
  inputProperty: string | null
}

// Le détail d'une ligne : `data` en entier, chargé à la demande par son identifiant.
export type AuditLogDetailRow = AuditLogBaseRow & { data: AuditDataJson }

export interface IAuditReadRepository {
  // Une page filtrée et triée du journal, le nombre total de lignes qui correspondent aux filtres, et le nombre de pages
  // (`totalPage`, 0 sans résultat). `query.authorIds` borne les auteurs : le service du profil y met la fiche de la session.
  // `hiddenCategories` : les catégories que le lecteur n'a pas le droit de voir (`AUDIT_SYSTEM_ONLY_CATEGORIES` pour tout autre que le rôle
  // système) ; elles sont exclues de la page **et** du total, quel que soit le filtre `categories` demandé.
  findPage(
    query: ListAuditLogsQuery,
    scope?: { hiddenCategories?: readonly string[] }
  ): Promise<{
    rows: AuditLogRow[]
    total: number
    totalPage: number
  }>
  findById(id: string): Promise<AuditLogDetailRow | null>
  // Combien de fois un auteur a **créé** une location ou vente, un bien ou un client dans `[from, to[` (une borne `null` ne limite pas),
  // par action et par catégorie (une transaction est « vente » ou « location » selon son mode) : ce que comptent les indicateurs de
  // « Mes activités ».
  countCreations(query: {
    authorId: string
    from: Date | null
    to: Date | null
  }): Promise<{ action: string; category: string; total: number }[]>
}
