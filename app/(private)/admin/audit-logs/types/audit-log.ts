// Ce que l'utilisateur connecté peut faire sur le journal d'audit, calculé côté serveur
// (`services/audit-logs.abilities.ts`) : la page masque ce qui est refusé, l'API refuse vraiment. Lire le journal de
// l'agence (`audit-log:read-all`) est la condition d'accès à la page ; l'API la vérifie à chaque lecture.
export type AuditLogAbilities = {
  // Restaurer une donnée supprimée : `audit-log:restore`, réservée au rôle système. Elle donne le filtre « À restaurer » ;
  // la restauration elle-même viendra avec les `restore` des features.
  canRestore: boolean
}
