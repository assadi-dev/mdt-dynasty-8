"use server"

import type {
  ActivitySummaryDto,
  ListMyActivitiesDto,
} from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"

// Server actions de lecture, appelées par TanStack Query depuis l'onglet « Mes activités ».
// Un refus (session expirée, filtre invalide) lève : la requête passe en erreur et l'onglet
// propose de réessayer.
export async function listActivitiesAction(dto: ListMyActivitiesDto) {
  return AuditServicesImpl.listMyActivities(dto)
}

export async function getActivitySummaryAction(dto: ActivitySummaryDto) {
  return AuditServicesImpl.getMyActivitySummary(dto)
}
