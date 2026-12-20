import type { DecoratorsSqlInfer, DecoratorsSqlInsert } from "@/db/schemas"

import type {
  ListCatalogDecoratorsQuery,
  ListDecoratorsQuery,
} from "../dto/schema"

// Champs modifiables d'un décorateur, tous facultatifs (modification partielle). La photo a sa propre
// écriture (`setPhoto`).
export type DecoratorsSqlUpdate = Partial<
  Pick<
    DecoratorsSqlInsert,
    | "firstName"
    | "lastName"
    | "phone"
    | "email"
    | "experience"
    | "averageCreationTime"
    | "decorationType"
  >
>

// Un décorateur, la clé du fichier de sa photo dans le stockage (`medias.key`) : null sans photo, ou si le
// média a été supprimé ; et le nombre de ses réalisations (celles dont le média n'est pas supprimé).
export type DecoratorRow = {
  decorator: DecoratorsSqlInfer
  photoKey: string | null
  worksCount: number
}

// Une réalisation et son fichier. `deleted` : le média a été supprimé ailleurs (suppression douce) ; la
// réalisation ne s'affiche plus, mais son fichier reste à effacer.
export type DecoratorWorkRow = {
  decoratorId: string
  mediaId: string
  key: string
  name: string
  position: number
  deleted: boolean
}

// Les décorateurs supprimés (suppression douce) ne sont jamais renvoyés.
export interface IDecoratorsReadRepository {
  findById(id: string): Promise<DecoratorRow | null>
  // Les décorateurs demandés (non supprimés), dans n'importe quel ordre : l'avant d'une suppression, pour le journal d'audit.
  findByIds(ids: string[]): Promise<DecoratorRow[]>
  // Une page filtrée et triée, et le nombre total de lignes qui correspondent aux filtres.
  findPage(
    query: ListDecoratorsQuery
  ): Promise<{ rows: DecoratorRow[]; total: number }>
  // Une page de la **page publique** `/decorators`, et son total. Sa recherche ne porte que sur le prénom, le nom et le type
  // de décoration : jamais sur le téléphone, l'email ni l'expérience (qu'un visiteur ne doit pas pouvoir deviner). Le tri
  // par nom départage par le prénom, puis par l'id.
  findCatalogPage(
    query: ListCatalogDecoratorsQuery
  ): Promise<{ rows: DecoratorRow[]; total: number }>
  // Les `limit` derniers décorateurs inscrits, du plus récent au plus ancien (`createdAt`, puis `id` pour départager).
  // Sans pagination ni filtre : une seule requête.
  findLatest(limit: number): Promise<DecoratorRow[]>
  // Ce média est-il la photo d'un décorateur (non supprimé) ?
  isPhoto(mediaId: string): Promise<boolean>
  // Ce média est-il une réalisation d'un décorateur (non supprimé) ?
  isWork(mediaId: string): Promise<boolean>
  // Les réalisations des décorateurs demandés, dans l'ordre (rang, puis id), médias supprimés compris.
  findWorks(decoratorIds: string[]): Promise<DecoratorWorkRow[]>
  // Parmi ces médias, ceux qui sont déjà la réalisation d'un décorateur.
  findUsedWorkMediaIds(mediaIds: string[]): Promise<string[]>
}

export interface IDecoratorsWriteRepository {
  create(data: DecoratorsSqlInsert): Promise<DecoratorsSqlInfer>
  // null si le décorateur n'existe pas (ou plus).
  update(
    id: string,
    data: DecoratorsSqlUpdate
  ): Promise<DecoratorsSqlInfer | null>
  // Pose le média de la photo, ou la retire (`null`). false si le décorateur n'existe pas (ou plus).
  setPhoto(id: string, photoId: string | null): Promise<boolean>
  // Pose les rangs 1..n dans l'ordre de la liste : une réalisation déjà là change de rang, une nouvelle est
  // ajoutée. **Ne retire rien** (cf. `deleteWorks`), et ne prend jamais celle d'un autre décorateur.
  setWorks(decoratorId: string, mediaIds: string[]): Promise<void>
  // Suppression réelle des lignes : à n'appeler qu'une fois les fichiers effacés du stockage.
  deleteWorks(mediaIds: string[]): Promise<void>
  // Suppression douce. false si le décorateur n'existe pas (ou plus).
  delete(id: string): Promise<boolean>
  // Suppression douce. Renvoie les ids réellement supprimés : un identifiant inconnu ou déjà supprimé n'y
  // figure pas.
  deleteMany(ids: string[]): Promise<string[]>
}
