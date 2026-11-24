import type { Paginated } from "@/core/params"
import type { Permission } from "@/features/roles/entities/permissions"

import type {
  Account,
  BootstrapAdminDto,
  ChangeEmailDto,
  ChangeMyPasswordDto,
  CurrentUser,
  DeleteMyAccountDto,
  ListAccountsDto,
  MyAccount,
} from "../dto/schema"

export type AccountsServices = {
  // null si pas de session, compte archivé ou bloqué. Dans `runAsUser`, l'utilisateur est celui de l'identifiant
  // donné (pas de cookie), avec les mêmes contrôles : compte archivé, suspendu, rôle.
  getCurrentUser(): Promise<CurrentUser | null>
  // Exécute `run` au nom du compte `userId`, sans cookie de session : tout service appelé dedans le voit comme
  // l'utilisateur courant. Réservé à un appelant qui a **déjà authentifié** l'identifiant (le `sub` d'un jeton
  // OAuth vérifié, serveur MCP) ; ne vérifie ni le compte ni ses droits, `getCurrentUser` s'en charge à chaque
  // lecture. Les actions sensibles du compte (mot de passe, sessions, suppression) exigent toujours le cookie.
  // Lève UnauthenticatedError sur un identifiant vide.
  runAsUser<T>(userId: string, run: () => Promise<T>): Promise<T>
  // Lève UnauthenticatedError.
  requireUser(): Promise<CurrentUser>
  // Lève en plus ForbiddenError si la permission manque.
  requirePermission(permission: Permission): Promise<CurrentUser>
  // `account:read`. Page filtrée et triée des comptes de connexion (page Comptes) ; sans argument :
  // première page, défauts. Lève UnauthenticatedError, ForbiddenError, ValidationError.
  collections(query?: ListAccountsDto): Promise<Paginated<Account>>
  // Un compte Admin (rôle `system`) existe-t-il ? Public : appelé avant toute connexion,
  // il ne renvoie qu'un booléen. Faux = l'application n'est pas encore initialisée.
  hasAdminAccount(): Promise<boolean>
  // Crée le premier Admin ; refuse s'il en existe déjà un (pas de contournement du RBAC).
  bootstrapAdmin(
    dto: BootstrapAdminDto
  ): Promise<{ email: string; temporaryPassword: string | null }>
  // Infos du compte connecté pour « Mon profil ». Lève UnauthenticatedError.
  getMyAccount(): Promise<MyAccount>
  // Change l'email du compte connecté, mot de passe actuel redemandé. Lève
  // ValidationError, InvalidPasswordError, Conflict (déjà utilisé / inchangé).
  changeEmail(dto: ChangeEmailDto): Promise<{ email: string }>
  // Change le mot de passe du compte connecté SANS demander l'actuel : la session suffit. Les
  // autres appareils sont déconnectés, celui-ci reste ouvert. Lève ValidationError,
  // UnauthenticatedError.
  changeMyPassword(dto: ChangeMyPasswordDto): Promise<void>
  // Déconnecte le compte connecté de tous ses appareils, celui-ci compris. Lève
  // UnauthenticatedError.
  signOutEverywhere(): Promise<void>
  // Supprime le compte connecté, mot de passe actuel redemandé : le compte disparaît de la
  // base, sa fiche employé est archivée. Lève ValidationError, InvalidPasswordError,
  // Conflict (dernier Admin), UnauthenticatedError.
  deleteMyAccount(dto: DeleteMyAccountDto): Promise<void>
  // Écrit `account.sign-in` dans le journal d'audit : appelée par le hook de création de session de Better Auth (`lib/auth.ts`), donc
  // **sans session** (celle-ci vient de s'ouvrir). L'auteur est la fiche du compte ; sans fiche, la ligne s'écrit sans auteur. Aucun
  // appareil ni adresse IP n'est gardé (point non tranché de `decisions/historique-des-actions.md`). Ne lève jamais.
  recordSignIn(userId: string): Promise<void>
  // Aligne `user.name` (nom de la session Better Auth) sur la fiche employé : « prénom nom ».
  // Agit sur le compte connecté uniquement, jamais sur un autre. Lève UnauthenticatedError.
  syncMyAccountName(person: {
    firstName: string
    lastName: string
  }): Promise<void>
}
