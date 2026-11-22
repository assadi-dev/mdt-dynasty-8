import type { PropertiesSqlInfer, PropertiesSqlInsert } from "@/db/schemas"

import type {
  ListCatalogPropertiesQuery,
  ListPropertiesQuery,
} from "../dto/schema"

// Les champs d'un bien que ce repository écrit : tous sauf les champs de gestion.
export type PropertiesSqlData = Omit<
  PropertiesSqlInsert,
  "id" | "createdAt" | "updatedAt" | "deletedAt"
>

// Un bien en ligne de la liste de choix, avec le nom de son type de propriété (`null` : un bien sans type).
export type PropertyOptionRow = Pick<
  PropertiesSqlInfer,
  | "id"
  | "name"
  | "typeId"
  | "commercialMode"
  | "rentalPrice"
  | "salePrice"
  | "isAvailable"
> & { typeName: string | null }

// Un bien du catalogue public : de quoi dessiner sa carte, rien de plus (la couverture se demande à `property-photos`).
export type CatalogPropertyRow = Pick<
  PropertiesSqlInfer,
  "id" | "name" | "isAvailable"
>

// Un bien de la fiche publique : les champs que sa projection publique reprend (les photos se demandent à
// `property-photos`), avec le nom de son type et de sa catégorie, `null` quand ils sont masqués ou supprimés.
export type CatalogPropertyDetailRow = Pick<
  PropertiesSqlInfer,
  | "id"
  | "name"
  | "tagline"
  | "address"
  | "description"
  | "isAvailable"
  | "mapView"
  | "commercialMode"
  | "rentalPrice"
  | "salePrice"
  | "chestType"
  | "chestCapacity"
  | "isFurnished"
> & { typeName: string | null; categoryName: string | null }

// Le bien dont on cherche les similaires : son id (à exclure) et ce qui sert à les trouver, son type (`null` : un bien sans
// type) et sa catégorie.
export type CatalogSimilarReference = Pick<
  PropertiesSqlInfer,
  "id" | "typeId" | "categoryId"
>

// Les biens supprimés (suppression douce) ne sont jamais renvoyés.
export interface IPropertiesReadRepository {
  findById(id: string): Promise<PropertiesSqlInfer | null>
  // Les biens qui existent parmi `ids`, dans un ordre quelconque : un identifiant inconnu ou supprimé n'y
  // figure pas.
  findByIds(ids: string[]): Promise<PropertiesSqlInfer[]>
  // Le nom des types et des catégories demandés, **masqués ou supprimés compris** : le journal d'audit fige le nom de ce que le bien
  // référençait, et un type masqué depuis reste nommé. Un identifiant inconnu n'y figure pas.
  findReferenceNames(
    typeIds: string[],
    categoryIds: string[]
  ): Promise<{
    types: { id: string; name: string }[]
    categories: { id: string; name: string }[]
  }>
  // Les biens **en ligne** (`isOnline`), disponibles ou non, pour la liste de choix du formulaire d'une location /
  // vente : une seule requête, sans pagination. Rangés par nom de type de propriété (les biens sans type en dernier), puis
  // par date de création du bien : un groupe tient donc en lignes consécutives.
  findOnlineOptions(): Promise<PropertyOptionRow[]>
  // Une page filtrée et triée, le nombre total de lignes qui correspondent aux filtres, et le
  // nombre de pages qu'elles font (`totalPage`, 0 sans résultat).
  findPage(
    query: ListPropertiesQuery
  ): Promise<{ rows: PropertiesSqlInfer[]; total: number; totalPage: number }>
  // Une page du **catalogue public** : les seuls biens catalogués — en ligne (`isOnline`), non supprimés, avec au moins
  // une photo active (la couverture : photo non retirée, média non supprimé) —, filtrés et triés (`id` départage). Le
  // nombre de biens qui correspondent aux filtres (`total`) et, parmi eux, les disponibles (`availableTotal`), comptés
  // avec le même `where` que la page.
  findCatalogPage(query: ListCatalogPropertiesQuery): Promise<{
    rows: CatalogPropertyRow[]
    total: number
    availableTotal: number
  }>
  // Un bien de la **fiche publique**, s'il est catalogué (même règle que `findCatalogPage` : en ligne, non supprimé, avec
  // au moins une photo active) ; `null` sinon — un bien hors ligne ne se distingue pas d'un id inconnu.
  findCatalogDetail(id: string): Promise<CatalogPropertyDetailRow | null>
  // Le type et la catégorie d'un bien **catalogué** (même règle que `findCatalogDetail`), de quoi chercher ses similaires ;
  // `null` sinon (inconnu, supprimé, hors ligne, sans photo active).
  findCatalogReference(id: string): Promise<CatalogSimilarReference | null>
  // Les biens similaires de `reference`, **en une seule requête**, `limit` au plus : les biens catalogués (en ligne, non
  // supprimés, avec une photo active — disponibles ou non) qui ont **la même catégorie ou le même type**, **jamais le
  // bien lui-même** (`reference.id`). Une ligne par bien, donc aucun doublon. Rangés du plus proche (catégorie **et** type
  // communs) au moins proche (un seul), puis du plus récent au plus ancien (`id` départage).
  findCatalogSimilar(
    reference: CatalogSimilarReference,
    limit: number
  ): Promise<CatalogPropertyRow[]>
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
  // Pose `isAvailable` ou `isOnline` (ou les deux) sur plusieurs biens en une seule requête. Renvoie les ids
  // réellement modifiés : un identifiant inconnu ou supprimé n'y figure pas.
  updateManyFlags(
    ids: string[],
    flags: Partial<Pick<PropertiesSqlData, "isAvailable" | "isOnline">>
  ): Promise<string[]>
}
