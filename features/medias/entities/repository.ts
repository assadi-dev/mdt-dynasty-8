import type { MediasSqlInfer, MediasSqlInsert } from "@/db/schemas"

// Les médias supprimés (suppression douce) ne sont jamais renvoyés.
export interface IMediasReadRepository {
  findById(id: string): Promise<MediasSqlInfer | null>
  findByKey(key: string): Promise<MediasSqlInfer | null>
  // Les médias trouvés parmi `ids` (une seule requête), dans l'ordre de la base : un identifiant inconnu
  // ou supprimé n'y figure pas.
  findByIds(ids: string[]): Promise<MediasSqlInfer[]>
  // Idem par clés : une clé inconnue ou supprimée n'y figure pas.
  findByKeys(keys: string[]): Promise<MediasSqlInfer[]>
}

export interface IMediasWriteRepository {
  // null si la clé est déjà prise. La clé est unique **à vie** : celle d'un média supprimé en douce
  // reste réservée.
  create(data: MediasSqlInsert): Promise<MediasSqlInfer | null>
  // Suppression douce. false si le média n'existe pas (ou plus).
  delete(id: string): Promise<boolean>
  // Suppression douce. Renvoie les ids réellement supprimés : un identifiant inconnu ou déjà
  // supprimé n'y figure pas.
  deleteMany(ids: string[]): Promise<string[]>
}
