import type { Paginated } from "@/core/params"

import type {
  CreateZoneDto,
  DeleteManyZonesDto,
  DeleteManyZonesResult,
  ListZonesDto,
  UpdateZoneDto,
  Zone,
  ZoneSeedFile,
  ZoneWithUsage,
} from "../dto/schema"

// Chaque méthode vérifie d'abord la session et la permission (UnauthenticatedError,
// ForbiddenError), puis valide l'entrée (ValidationError) ; `seedDefaults` (le seed tourne sans
// session) est la seule exception.
export type ZonesServices = {
  // `zone:read`. Lève NotFound.
  getById(id: string): Promise<Zone>
  // `zone:read`. Page filtrée et triée ; sans argument : première page, défauts. Chaque zone porte le nombre de
  // marges (types de transaction) qui l'utilisent.
  collections(query?: ListZonesDto): Promise<Paginated<ZoneWithUsage>>
  // `zone:create`. Lève Conflict si le nom est déjà pris par une autre zone.
  create(dto: CreateZoneDto): Promise<Zone>
  // `zone:update`. Modification partielle. Lève NotFound, et Conflict si le nouveau nom est déjà
  // pris par une autre zone.
  update(id: string, dto: UpdateZoneDto): Promise<Zone>
  // `zone:delete`. Suppression douce. Lève NotFound, et Conflict (409) si une marge (type de transaction) a la
  // zone pour secteur : il faut d'abord l'en retirer. Sinon la zone disparaît aussi de la fiche des employés
  // qui y sont affectés (leur affectation est retirée, dans la même transaction SQL).
  delete(id: string): Promise<void>
  // `zone:delete`. Suppression douce de plusieurs zones, résultat zone par zone : un identifiant
  // inconnu ou déjà supprimé, ou une zone qu'une marge utilise, est en `fail` avec sa raison, sans faire
  // échouer les autres. Ne lève que pour une entrée invalide ou un accès refusé.
  deleteMany(dto: DeleteManyZonesDto): Promise<DeleteManyZonesResult>
  // Seed, sans contrôle de permission (il tourne sans session). Complète la table : crée une zone pour chaque entrée
  // du fichier d'amorçage (`[{ name, description? }]`) dont le nom n'existe pas encore (casse ignorée, **zones
  // supprimées comprises**, doublons du fichier retirés) et renvoie celles créées ; ne modifie et ne ressuscite
  // jamais une zone existante. `[]` quand tout y est déjà. Lève ValidationError si le fichier n'a pas la bonne forme.
  seedDefaults(file: ZoneSeedFile): Promise<Zone[]>
}
