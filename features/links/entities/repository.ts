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

// Les liens vivent dans la table `bookmarks`. Un utilisateur ne voit que les liens publics et ses
// propres liens personnels ; les liens supprimés (suppression douce) ne sont jamais renvoyés.
export interface ILinksReadRepository {
  findVisibleById(id: string, userId: string): Promise<BookmarksSqlInfer | null>
  // Une page triée et cherchée des liens visibles, les liens publics d'abord, et le nombre total
  // de liens qui correspondent à la recherche.
  findPage(
    query: ListLinksQuery,
    userId: string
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
}
