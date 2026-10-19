import type { PropertiesSqlInfer, PropertiesSqlInsert } from "@/db/schemas"

import type { ListPropertiesQuery } from "../dto/schema"

// Les champs d'un bien que ce repository écrit : tous sauf la couverture, que seule la feature
// `property-photos` écrit (`properties.cover_media_id`), et les champs de gestion.
export type PropertiesSqlData = Omit<
  PropertiesSqlInsert,
  "id" | "coverMediaId" | "createdAt" | "updatedAt" | "deletedAt"
>

// Les biens supprimés (suppression douce) ne sont jamais renvoyés.
export interface IPropertiesReadRepository {
  findById(id: string): Promise<PropertiesSqlInfer | null>
  // Une page filtrée et triée, et le nombre total de lignes qui correspondent aux filtres.
  findPage(
    query: ListPropertiesQuery
  ): Promise<{ rows: PropertiesSqlInfer[]; total: number }>
}

export interface IPropertiesWriteRepository {
  create(data: PropertiesSqlData): Promise<PropertiesSqlInfer>
  // Remplace les champs du bien. null si le bien n'existe pas (ou plus).
  update(
    id: string,
    data: PropertiesSqlData
  ): Promise<PropertiesSqlInfer | null>
  // Suppression douce. false si le bien n'existe pas (ou plus).
  delete(id: string): Promise<boolean>
  // Suppression douce. Renvoie les ids réellement supprimés : un identifiant inconnu ou déjà
  // supprimé n'y figure pas.
  deleteMany(ids: string[]): Promise<string[]>
}
