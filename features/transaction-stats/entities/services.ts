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
  // (supprimées comprises), `now` étant l'instant où l'on compte les jours des contrats en cours.
  // Idempotente : relancée, elle ne crée rien. Renvoie le nombre de lignes créées. Appelée par le seed et
  // par le travail en arrière-plan ; c'est l'appelant qui contrôle les droits.
  populate(now?: Date): Promise<number>
  // `transaction-stats:populate` (réservée au rôle système). Accepte la demande, confie le peuplement à
  // `schedule` et rend la main tout de suite. Le résultat (lignes créées, ou erreur) est écrit dans les
  // journaux du serveur : l'appelant ne l'attend pas. Lève UnauthenticatedError, ForbiddenError.
  populateInBackground(
    schedule: PopulationSchedule
  ): Promise<PopulationAccepted>
}
