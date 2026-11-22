import type { Paginated } from "@/core/params"
import type { AuditValueJson } from "@/db/schemas"

import type {
  ActivityPage,
  ActivitySummary,
  ActivitySummaryDto,
  AuditChange,
  AuditLog,
  AuditLogDetail,
  ListAuditLogsDto,
  ListMyActivitiesDto,
  RecordAuditDto,
} from "../dto/schema"
import type { AuditResource } from "./audit-catalog"
import type { AuditSource } from "./audit-diff"

export type AuditServices = {
  // Activités de l'utilisateur connecté, de la plus récente à la plus ancienne, par page.
  // Chacun voit les siennes : pas de permission. Lève ValidationError, UnauthenticatedError.
  listMyActivities(dto?: ListMyActivitiesDto): Promise<ActivityPage>
  // Indicateurs de l'utilisateur connecté sur une période.
  getMyActivitySummary(dto?: ActivitySummaryDto): Promise<ActivitySummary>

  // `audit-log:read-all`. Le journal de l'agence : une page filtrée et triée (sans argument : première page, la plus récente d'abord),
  // chaque ligne en vue (titre, résumé, auteur, cible figée), jamais `data` en entier. Le filtre `restorable` est réservé au rôle
  // système. Lève UnauthenticatedError, ForbiddenError, ValidationError.
  collections(query?: ListAuditLogsDto): Promise<Paginated<AuditLog>>
  // `audit-log:read-all`. Le détail d'une ligne, chargé à la demande : ce qui a changé, ce qui a été saisi ou l'instantané de ce
  // qui a été supprimé, en libellé / valeur. Lève UnauthenticatedError, ForbiddenError, ValidationError, NotFound.
  getById(id: string): Promise<AuditLogDetail>

  // Écrit une action dans le journal. **Ne lève jamais** : une ligne invalide ou une base qui refuse est consignée
  // (`console.error`) et l'action de l'appelant continue (décidé le 19/11/2026 : une vente ne tombe pas parce qu'une ligne d'audit
  // n'a pas pu s'écrire). Ni session ni permission ici : l'appelant a déjà contrôlé les droits de l'action et donne l'auteur
  // (`currentUser.employeeId`) ; la connexion, elle, s'écrit sans session.
  record(event: RecordAuditDto): Promise<void>
  // Écrit les lignes d'**une même action groupée** (une par élément) en une requête. Elles partagent un `batchId`, généré s'il
  // manque, dès qu'il y en a plus d'une. Mêmes garanties que `record` ; une ligne invalide est écartée, les autres s'écrivent.
  recordMany(events: RecordAuditDto[]): Promise<void>

  // Pures, pour les features qui journalisent. `changes` : ce qui a changé entre `before` et `after` sur les champs du catalogue
  // (vide si rien : on n'écrit alors aucune ligne). `values` : la saisie d'une création ou l'instantané d'une suppression.
  changes(
    resource: AuditResource,
    before: AuditSource,
    after: AuditSource
  ): AuditChange[]
  values(
    resource: AuditResource,
    source: AuditSource
  ): Record<string, AuditValueJson>
}
