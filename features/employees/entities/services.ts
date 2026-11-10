import type { Paginated } from "@/core/params"

import type {
  ChangePasswordResult,
  ChangeRoleManyEmployeesDto,
  SetZonesManyEmployeesDto,
  ChangeRoleDto,
  CheckLoginDto,
  CheckLoginResult,
  CreateEmployeeDto,
  CreateEmployeeResult,
  DeleteManyEmployeesDto,
  Employee,
  EmployeeGrade,
  EmployeeProfile,
  EmployeeSuspension,
  LiftManyEmployeesDto,
  ListEmployeesDto,
  ListTeamDto,
  ManyEmployeesResult,
  RevokeAllSessionsResult,
  RevokeSessionsManyEmployeesDto,
  SuspendEmployeeDto,
  SuspendManyEmployeesDto,
  TeamMember,
  UpdateEmployeeDto,
  UpdateMyProfileDto,
  UpdatePhotoDto,
} from "../dto/schema"

// Chaque méthode de gestion vérifie d'abord la session et les permissions (UnauthenticatedError,
// ForbiddenError), puis valide l'entrée (ValidationError). On ne gère que les membres de rang
// inférieur au sien (Forbidden), les Admin exceptés ; on ne donne que des grades de rang
// inférieur (Forbidden). Hors `getById`, `collections` et « Mon profil », une fiche introuvable
// lève NotFound.
//
// Un employé a toujours un compte de connexion : le service le crée, le supprime et change son
// mot de passe **lui-même, par Better Auth** (`auth.$context`), pas par un repository (exception
// à `convention-code-metier.md`, cf. `decisions/employes.md`). Better Auth et Drizzle n'ont pas
// de transaction commune : chaque méthode ordonne ses écritures pour qu'un échec ne laisse ni un
// login sans fiche ni un compte encore actif sur une fiche supprimée.
export type EmployeesServices = {
  // Fiche de l'employé connecté. Lève UnauthenticatedError, NotFound (compte sans fiche).
  getMyProfile(): Promise<EmployeeProfile>
  // L'adresse stable de la photo de l'employé connecté (« Mon profil », avatar du shell), `null` sans photo.
  // Lève UnauthenticatedError.
  getMyPhotoUrl(): Promise<string | null>
  // Met à jour sa propre fiche (pas de permission `employee:update` : elle vise la fiche
  // des autres). Lève ValidationError, UnauthenticatedError, NotFound.
  updateMyProfile(dto: UpdateMyProfileDto): Promise<EmployeeProfile>
  // `employee:read`. Lève NotFound.
  getById(id: string): Promise<Employee>
  // `employee:read`. Page filtrée et triée ; sans argument : première page, défauts. Les employés
  // dont le compte a le rôle système (Admin) n'y figurent jamais (page et total).
  collections(query?: ListEmployeesDto): Promise<Paginated<Employee>>
  // Le trombinoscope : l'équipe de l'agence, une page de membres (nom, grade, téléphone, photo
  // signée), du plus haut rang au plus bas, puis par nom. Exige une session et **aucune
  // permission** : c'est l'annuaire de l'agence, vu de tout employé (cf. `decisions/trombinoscope.md`).
  // Aucune donnée RH n'en sort (IBAN, naissance, secteurs, identifiant de connexion). Lève
  // UnauthenticatedError, ValidationError.
  team(query?: ListTeamDto): Promise<Paginated<TeamMember>>
  // `employee:read` ou `account:read`. Les grades (rôles) existants, du plus haut rang au plus bas : les choix du
  // filtre « Grade » de la liste (pas besoin de `role:read` pour filtrer les employés).
  grades(): Promise<EmployeeGrade[]>
  // Mêmes droits que `create` (sinon on pourrait sonder quels comptes existent). Dit si l'identifiant
  // donné est libre : rend l'email qu'il donnerait (`<login>@<domaine>`), ne crée rien. Une vérification
  // **à titre indicatif** : un compte peut être créé entre-temps, c'est `create` qui tranche. Lève
  // ValidationError (identifiant vide, trop long, caractères refusés), Conflict (identifiant déjà pris).
  checkLogin(dto: CheckLoginDto): Promise<CheckLoginResult>
  // `employee:create` et `account:create`. Crée le compte de connexion puis la fiche ; si la fiche
  // échoue, le compte est supprimé. Le grade (`roleId`) doit être de rang inférieur au sien. Lève
  // NotFound (grade inconnu), Forbidden (grade trop haut), Conflict (identifiant déjà pris).
  create(dto: CreateEmployeeDto): Promise<CreateEmployeeResult>
  // `employee:update`. Modification partielle de la fiche (pas du grade, du mot de passe ni de la
  // photo) ; le nom du compte suit la fiche. On peut modifier sa propre fiche.
  update(id: string, dto: UpdateEmployeeDto): Promise<Employee>
  // `employee:delete` et `account:delete`. Supprime le compte de connexion (ses sessions suivent)
  // puis archive la fiche (suppression douce). Le compte part en premier : en cas d'échec ensuite,
  // personne ne peut plus se connecter et l'appel se rejoue. Lève Conflict pour le dernier Admin
  // ou pour sa propre fiche (« Mon profil › Préférences »).
  delete(id: string): Promise<void>
  // Mêmes droits et mêmes règles que `delete`, pour plusieurs employés, **un par un et dans
  // l'ordre** (le décompte des Admin voit les suppressions précédentes). Rend `{ success, fail }` :
  // un employé refusé (sa propre fiche, un rang supérieur, le dernier Admin, introuvable) est en
  // `fail` avec sa raison, sans empêcher les autres. Ne lève que pour une demande invalide
  // (ValidationError) ou refusée (ForbiddenError).
  deleteMany(dto: DeleteManyEmployeesDto): Promise<ManyEmployeesResult>
  // `account:reset-password`. Remplace le mot de passe du compte par un mot de passe temporaire
  // généré (jamais choisi) et ferme ses sessions. Lève Conflict (fiche sans compte, ou la sienne :
  // « Mon profil »).
  changePassword(id: string): Promise<ChangePasswordResult>
  // `account:revoke-sessions`. Ferme toutes les sessions du compte, sur tous ses appareils : il devra
  // se reconnecter (son mot de passe ne change pas). Lève Conflict (fiche sans compte, ou la sienne :
  // « Mon profil › Déconnecter tous les appareils »), Forbidden (rang supérieur), NotFound.
  revokeSessions(id: string): Promise<void>
  // Mêmes droits et mêmes règles que `revokeSessions`, pour plusieurs employés, un par un et dans
  // l'ordre. Rend `{ success, fail }` : un employé refusé (sa propre fiche, sans compte, rang supérieur,
  // introuvable) est en `fail` avec sa raison, sans empêcher les autres. Ne lève que pour une demande
  // invalide (ValidationError) ou refusée (ForbiddenError).
  revokeSessionsMany(
    dto: RevokeSessionsManyEmployeesDto
  ): Promise<ManyEmployeesResult>
  // `account:revoke-sessions`. « Tout déconnecter » : ferme les sessions de **tous les comptes connectés
  // que l'on gère** (rang inférieur au sien ; un Admin les gère tous), sur tous leurs appareils. La
  // session de l'appelant est épargnée. Rend le nombre de comptes déconnectés.
  revokeAllSessions(): Promise<RevokeAllSessionsResult>
  // Pose un média déjà envoyé (`photoId`) ou retire la photo (`null`) ; l'ancienne photo est
  // supprimée du stockage. L'employé change sa propre photo sans permission ; tout autre employé
  // demande `employee:update-photo` (ou `employee:*`) et un rang inférieur ; le rôle système peut
  // tout. Lève UnauthenticatedError, ForbiddenError (permission manquante), Forbidden (rang), NotFound
  // (fiche ou média), BadRequest (le fichier n'est pas une image).
  updatePhoto(id: string, dto: UpdatePhotoDto): Promise<Employee>
  // `account:assign-role`. Change le grade, donc le rôle du compte. Lève Conflict (fiche sans
  // compte, la sienne, ou rétrograder le dernier Admin), NotFound (grade), Forbidden.
  changeRole(id: string, dto: ChangeRoleDto): Promise<Employee>
  // Mêmes droits et mêmes règles que `changeRole`, pour plusieurs employés et **un même grade**, un par
  // un et dans l'ordre (le décompte des Admin voit les rétrogradations précédentes). Le grade est vérifié
  // une fois : inconnu (NotFound) ou trop haut (Forbidden), toute la demande est refusée. Rend
  // `{ success, fail }` : un employé refusé (sa propre fiche, sans compte, rang supérieur, dernier Admin,
  // introuvable) est en `fail` avec sa raison ; un employé qui a déjà ce grade compte comme réussi.
  changeRoleMany(dto: ChangeRoleManyEmployeesDto): Promise<ManyEmployeesResult>
  // `employee:update`. Affecte plusieurs employés aux mêmes zones : `zoneIds` **remplace** l'affectation de chacun (une
  // liste vide la retire), comme `update` avec `zoneIds`, un par un et dans l'ordre. Chaque zone est vérifiée une fois
  // (BadRequest si inconnue ou supprimée ; `zone:read` est exigé pour la désigner). Rend `{ success, fail }` : un employé
  // refusé (rang supérieur, introuvable) est en `fail` avec sa raison, sans empêcher les autres ; modifier sa propre fiche est permis,
  // comme `update`.
  setZonesMany(dto: SetZonesManyEmployeesDto): Promise<ManyEmployeesResult>
  // `account:suspend`. Suspend l'employé pour le `reason` donné : la suspension entre dans l'historique
  // (`employee_suspensions`), qui est **l'unique source** du blocage : le compte est refusé dès
  // l'appel, à la connexion comme à chaque requête, et ses sessions ouvertes sont fermées.
  // `startedAt` : aujourd'hui (absent : l'instant de l'appel) ou un jour passé, jamais le futur ;
  // `endedAt` : une date future, ou `null` pour une durée indéterminée (jusqu'à `lift`), jamais
  // omis. Lève Conflict (fiche sans compte, la sienne, déjà suspendu), Forbidden (rang supérieur),
  // NotFound.
  suspend(id: string, dto: SuspendEmployeeDto): Promise<Employee>
  // Mêmes droits et mêmes règles que `suspend`, pour plusieurs employés, **un par un et dans
  // l'ordre**, avec un même motif, un même début et une même fin. Rend `{ success, fail }` : un employé refusé est
  // en `fail` avec sa raison, sans empêcher les autres. Ne lève que pour une demande invalide
  // (ValidationError) ou refusée (ForbiddenError).
  suspendMany(dto: SuspendManyEmployeesDto): Promise<ManyEmployeesResult>
  // `account:unsuspend`. Lève la suspension avant son terme : la fin de la suspension en cours est
  // ramenée à l'instant de l'appel, le compte se rouvre aussitôt. Lève Conflict (fiche sans compte, ou pas
  // suspendu), Forbidden (rang supérieur), NotFound.
  lift(id: string): Promise<Employee>
  // Mêmes droits et mêmes règles que `lift`, pour plusieurs employés, **un par un et dans l'ordre**.
  // Rend `{ success, fail }` : un employé refusé (pas suspendu, sans compte, rang supérieur,
  // introuvable) est en `fail` avec sa raison, sans empêcher les autres. Ne lève que pour une demande
  // invalide (ValidationError) ou refusée (ForbiddenError).
  liftMany(dto: LiftManyEmployeesDto): Promise<ManyEmployeesResult>
  // `employee:read`. L'historique des suspensions de l'employé, la plus récente d'abord. Lève
  // NotFound.
  suspensions(id: string): Promise<EmployeeSuspension[]>
}
