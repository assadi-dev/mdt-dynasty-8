// Écrit un objet en query string (`page=2&isDead=false`). Les valeurs absentes (`undefined`,
// `null`, texte vide) sont omises : l'API applique alors ses valeurs par défaut.
export function toQueryString(query: Record<string, unknown>) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue
    params.set(key, String(value))
  }
  return params.toString()
}
