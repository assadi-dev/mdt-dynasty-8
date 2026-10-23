import type { ListTeamDto } from "@/features/employees/dto/schema"

const COLLECTION = ["team-members", "collection"] as const

export const TEAM_MEMBERS = {
  // Préfixe de toutes les pages de la liste : la page Employés l'invalide quand une fiche ou un
  // grade change, pour que le trombinoscope ne montre pas l'ancienne équipe.
  collection: COLLECTION,
  collectionPage: (query: ListTeamDto) =>
    [...COLLECTION, "page", query] as const,
} as const
