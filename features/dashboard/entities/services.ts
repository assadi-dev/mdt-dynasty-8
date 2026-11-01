import type { DashboardKpis, DashboardKpisDto } from "../dto/schema"

export type DashboardServices = {
  // Session seulement : tout compte connecté lit les indicateurs, aucun rôle n'est exclu. Le **périmètre**
  // dépend du droit `dashboard:read-team-stats` : avec lui, l'agence entière ; sans lui, les seules
  // transactions que l'employé a vendues. `query` borne les contrats par leur date de début (`from`, `to`) ;
  // sans elle, tous comptent. `now` fixe l'instant du calcul (semaine en cours, jours des contrats qui
  // courent). Lève UnauthenticatedError, ValidationError.
  kpis(query?: DashboardKpisDto, now?: Date): Promise<DashboardKpis>
}
