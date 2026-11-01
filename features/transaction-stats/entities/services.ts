import type {
  TransactionsSqlInfer,
  TransactionStatsSqlInfer,
  TransactionStatsSqlInsert,
} from "@/db/schemas"

// Ce qui planifie le travail pour après la réponse : l'appelant (une route) lui passe `after` de
// `next/server`. Le service ne connaît pas Next.
export type PopulationSchedule = (task: () => Promise<void>) => void

// La réponse immédiate d'un peuplement en arrière-plan : il est accepté, pas terminé.
export type PopulationAccepted = {
  status: "accepted"
  acceptedAt: Date
}

export type TransactionStatsServices = {
  // Aucune vérification de permission : crée la ligne de suivi des transactions qui n'en ont pas encore
  // (les supprimées n'en ont jamais), `now` étant l'instant où l'on compte les jours des contrats en cours.
  // Idempotente : relancée, elle ne crée rien. Renvoie le nombre de lignes créées. Appelée par le seed et
  // par le travail en arrière-plan ; c'est l'appelant qui contrôle les droits.
  populate(now?: Date): Promise<number>
  // Aucune vérification de permission : retire la ligne de suivi des transactions supprimées (une transaction
  // supprimée est traitée comme si elle n'avait jamais existé). Le service `transactions` retire déjà la
  // sienne à chaque suppression ; ceci rattrape celles d'avant cette règle. Idempotente. Renvoie le nombre de
  // lignes retirées. Appelée par le seed et par le travail en arrière-plan.
  purgeDeleted(): Promise<number>
  // `transaction-stats:populate` (réservée au rôle système). Accepte la demande, confie le peuplement et le
  // retrait des lignes de transactions supprimées à `schedule` et rend la main tout de suite. Le résultat (lignes créées, ou erreur) est écrit dans les
  // journaux du serveur : l'appelant ne l'attend pas. Lève UnauthenticatedError, ForbiddenError.
  populateInBackground(
    schedule: PopulationSchedule
  ): Promise<PopulationAccepted>
  // Pure, sans permission ni accès à la base : la ligne de suivi que `transaction` (qui vient d'être créée
  // ou dont le statut vient de changer) doit avoir, `previous` étant la ligne d'avant (`null` si elle n'en avait pas).
  // Appelée par `transactions/`, qui l'écrit dans la même transaction SQL que la transaction. La fin du
  // contrat vient du changement (cf. `decisions/statistiques-revenus.md`) ; `now` est l'instant du changement.
  trackingRow(
    transaction: TransactionsSqlInfer,
    previous: TransactionStatsSqlInfer | null,
    now?: Date
  ): TransactionStatsSqlInsert
}
