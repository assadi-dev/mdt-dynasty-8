// Le regroupement par jour et le montant du fil sont ceux du journal d'audit, partagés avec la page admin (`lib/audit-log-format.ts`).
// Reste ici ce qui n'appartient qu'à « Mes activités » : l'écart des indicateurs.

// « +2 vs période précédente », « = période précédente », « −3 vs période précédente » ; `null` : la plage n'a pas de début (toute la
// période, ou « jusqu'au »), donc pas de période précédente à comparer.
export function formatKpiDelta(delta: number | null) {
  if (delta === null) return "Pas de période précédente"
  if (delta === 0) return "= période précédente"
  const sign = delta > 0 ? "+" : "−"
  return `${sign}${Math.abs(delta)} vs période précédente`
}
