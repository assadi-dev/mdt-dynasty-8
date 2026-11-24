// La date de la ligne `*.created` du journal d'audit quand la fiche est créée avec une date imposée (`createdAt`, facultatif : la
// reprise des données de la V1 date ses fiches de leur création d'origine). La ligne du journal prend alors **la même date** : l'historique
// repris garde ses dates, « Mes activités » et la page du journal le rangent à sa vraie place.
//
// **Réservée au rôle système**, comme la reprise elle-même (`import:run`). Le droit de créer une fiche permet de l'antidater (`createdAt`
// est ouvert à qui peut créer), pas d'antidater le journal : sans cette garde, tout compte qui crée pourrait choisir la date de sa propre
// ligne d'audit et fausser l'historique de l'agence. Sans date imposée, ou pour tout autre rôle : `undefined`, la base date la ligne à
// l'écriture. La fiche, elle, garde sa date dans tous les cas.
export function auditCreatedAt(
  user: { role?: { kind: string } | null },
  createdAt: string | undefined
): Date | undefined {
  if (!createdAt || user.role?.kind !== "system") return undefined
  return new Date(createdAt)
}
