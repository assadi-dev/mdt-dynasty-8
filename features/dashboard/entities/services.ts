import type {
  DashboardKpis,
  DashboardKpisDto,
  DashboardRevenueByZoneDto,
  RevenueByZone,
} from "../dto/schema"

export type DashboardServices = {
  // Session seulement : tout compte connecté lit les indicateurs, aucun rôle n'est exclu. Le **périmètre**
  // dépend du droit `dashboard:read-team-stats` : avec lui, l'agence entière ; sans lui, les seules
  // transactions que l'employé a vendues. `query` borne les contrats par leur date de début (`from`, `to`) ;
  // sans elle, tous comptent. `now` fixe l'instant du calcul (semaine en cours, jours des contrats qui
  // courent). Lève UnauthenticatedError, ValidationError.
  kpis(query?: DashboardKpisDto, now?: Date): Promise<DashboardKpis>
  // Le chiffre d'affaires de chaque secteur (zone), calculé comme le revenu total de `kpis` (mêmes règles de
  // session, de périmètre, de période et de calcul des jours dus) sur les contrats dont la marge a ce secteur.
  // `query.zoneIds` ne garde que ces secteurs ; absent, tous. Les contrats dont la marge n'a pas de secteur ne
  // figurent dans aucun. Lève UnauthenticatedError, ValidationError.
  revenueByZone(
    query?: DashboardRevenueByZoneDto,
    now?: Date
  ): Promise<RevenueByZone>
}
