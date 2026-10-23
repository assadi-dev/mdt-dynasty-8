import type { ListEmployeesDto } from "@/features/employees/dto/schema"

const COLLECTION = ["employees", "collection"] as const

export const EMPLOYEES = {
  // Préfixe de toutes les pages de la liste : l'invalider après une mutation les recharge toutes.
  collection: COLLECTION,
  collectionPage: (query: ListEmployeesDto) =>
    [...COLLECTION, "page", query] as const,
  detail: (id: string) => ["employees", "detail", id] as const,
  // Les choix du filtre « Grade » : hors du préfixe `collection`, une mutation d'employé ne les
  // recharge pas.
  grades: ["employees", "grades"] as const,
} as const
