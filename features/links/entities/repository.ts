import type { BookmarksSqlInfer, BookmarksSqlInsert } from "@/db/schemas"

import type { ListLinksQuery } from "../dto/schema"

// Champs modifiables d'un lien, tous facultatifs (modification partielle).
export type BookmarksSqlUpdate = Partial<
  Pick<BookmarksSqlInsert, "title" | "description" | "url" | "isPublic">
>

// Les en-têtes d'une page qui disent si elle accepte d'être affichée dans une autre application.
export type FramePolicy = {
  xFrameOptions: string | null
  contentSecurityPolicy: string | null
}

// Les liens vivent dans la table `bookmarks`, rattachés à la fiche employé de leur auteur. Un
// employé ne voit que les liens publics et ses propres liens personnels (`employeeId` : sa fiche,
// `null` pour un compte sans fiche, qui ne voit que les liens publics) ; les liens supprimés
// (suppression douce) ne sont jamais renvoyés.
export interface ILinksReadRepository {
  findVisibleById(
    id: string,
    employeeId: string | null
  ): Promise<BookmarksSqlInfer | null>
  // Les liens visibles parmi `ids` ; un id inconnu, supprimé ou invisible n'y figure pas.
  findVisibleByIds(
    ids: string[],
    employeeId: string | null
  ): Promise<BookmarksSqlInfer[]>
  // Une page triée et cherchée des liens visibles, les liens publics d'abord, et le nombre total
  // de liens qui correspondent à la recherche.
  findPage(
    query: ListLinksQuery,
    employeeId: string | null
  ): Promise<{ rows: BookmarksSqlInfer[]; total: number }>
  // Interroge la page (source externe) et rend ses en-têtes d'affichage, après les redirections.
  // null si elle ne répond pas, ou si une redirection mène hors d'une adresse publique.
  findFramePolicy(url: string): Promise<FramePolicy | null>
}

export interface ILinksWriteRepository {
  create(data: BookmarksSqlInsert): Promise<BookmarksSqlInfer>
  // null si le lien n'existe pas (ou plus).
  update(
    id: string,
    data: BookmarksSqlUpdate
  ): Promise<BookmarksSqlInfer | null>
  // Suppression douce. false si le lien n'existe pas (ou plus).
  delete(id: string): Promise<boolean>
  // Suppression douce, une seule requête, des **liens personnels de cet employé** seulement : un lien
  // public ou celui d'un autre n'est jamais touché, même s'il figure dans `ids`. Renvoie les ids
  // réellement supprimés.
  deleteMany(ids: string[], employeeId: string): Promise<string[]>
}
