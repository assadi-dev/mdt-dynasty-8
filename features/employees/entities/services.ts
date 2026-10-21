import type { Paginated } from "@/core/params"

import type {
  ChangePasswordResult,
  ChangeRoleDto,
  CreateEmployeeDto,
  CreateEmployeeResult,
  DeleteManyEmployeesDto,
  Employee,
  EmployeeGrade,
  EmployeeProfile,
  ListEmployeesDto,
  ManyEmployeesResult,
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
  // Met à jour sa propre fiche (pas de permission `employee:update` : elle vise la fiche
  // des autres). Lève ValidationError, UnauthenticatedError, NotFound.
  updateMyProfile(dto: UpdateMyProfileDto): Promise<EmployeeProfile>
  // `employee:read`. Lève NotFound.
  getById(id: string): Promise<Employee>
  // `employee:read`. Page filtrée et triée ; sans argument : première page, défauts.
  collections(query?: ListEmployeesDto): Promise<Paginated<Employee>>
  // `employee:read`. Les grades (rôles) existants, du plus haut rang au plus bas : les choix du
  // filtre « Grade » de la liste (pas besoin de `role:read` pour filtrer les employés).
  grades(): Promise<EmployeeGrade[]>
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
  // `employee:update-photo`. Pose un média déjà envoyé (`photoId`) ou retire la photo (`null`) ;
  // l'ancienne photo est supprimée du stockage. On peut changer sa propre photo. Lève NotFound
  // (média), BadRequest (le fichier n'est pas une image).
  updatePhoto(id: string, dto: UpdatePhotoDto): Promise<Employee>
  // `account:assign-role`. Change le grade, donc le rôle du compte. Lève Conflict (fiche sans
  // compte, la sienne, ou rétrograder le dernier Admin), NotFound (grade), Forbidden.
  changeRole(id: string, dto: ChangeRoleDto): Promise<Employee>
  // Bloque le compte de l'employé, avec le motif donné. **Pas encore implémenté** : ne fait rien
  // et ne renvoie rien (le blocage — motif et durée — viendra avec la page Comptes).
  ban(id: string, reason: string): Promise<void>
}
