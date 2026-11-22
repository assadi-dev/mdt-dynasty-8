// Le regroupement par jour et le montant du fil sont ceux du journal d'audit, partagés avec la page admin (`lib/audit-log-format.ts`).
// Reste ici ce qui n'appartient qu'à « Mes activités » : l'écart des indicateurs.

// « +2 vs période précédente », « = période précédente », « −3 vs période précédente »
export function formatKpiDelta(delta: number) {
  if (delta === 0) return "= période précédente"
  const sign = delta > 0 ? "+" : "−"
  return `${sign}${Math.abs(delta)} vs période précédente`
}
