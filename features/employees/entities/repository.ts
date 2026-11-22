import type {
  EmployeeSuspensionsSqlInfer,
  EmployeeSuspensionsSqlInsert,
  EmployeesSqlInfer,
  EmployeesSqlInsert,
  RolesSqlInfer,
} from "@/db/schemas"

import type {
  EmployeeZone,
  ListEmployeesQuery,
  ListTeamQuery,
} from "../dto/schema"

// Champs de la fiche qu'une modification touche, tous facultatifs.
export type EmployeesSqlUpdate = Partial<
  Pick<
    EmployeesSqlInsert,
    "firstName" | "lastName" | "gender" | "birthDate" | "phone" | "iban"
  >
>

// Le compte de connexion d'une fiche et le grade de celui-ci (le rôle du compte). Lu par
// jointure directe sur les tables `user` et `roles`, comme `accounts` lit la fiche : la table
// est partagée, le repository de l'autre feature n'est pas touché.
export type EmployeeAccountRow = {
  id: string
  email: string
  // Une suspension de la fiche est en cours (table `employee_suspensions`, sans fin ou fin pas
  // atteinte) : le compte ne peut ni se connecter ni agir.
  suspended: boolean
  role: {
    id: string
    name: string
    level: number
    kind: "system" | "default" | "custom"
  } | null
}

export type EmployeeRow = {
  employee: EmployeesSqlInfer
  account: EmployeeAccountRow | null
  // La clé du fichier de la photo dans le stockage (`medias.key`), null sans photo : le service la
  // signe, le repository ne parle pas au stockage.
  photoKey: string | null
}

// Les fiches supprimées (suppression douce) ne sont jamais renvoyées.
export interface IEmployeesReadRepository {
  // Fiche (non supprimée) rattachée à un compte, null si aucune.
  findByUserId(userId: string): Promise<EmployeesSqlInfer | null>
  findSectors(employeeId: string): Promise<string[]>
  // Les zones où la fiche est affectée (identifiant et nom, dans l'ordre du nom). Les zones supprimées (suppression
  // douce) n'en font pas partie.
  findZones(employeeId: string): Promise<EmployeeZone[]>
  // La fiche avec son compte et le grade de celui-ci, null si elle n'existe pas (ou plus).
  findById(id: string): Promise<EmployeeRow | null>
  // Une page filtrée et triée, le nombre total de lignes qui correspondent aux filtres, et le
  // nombre de pages qu'elles font (`totalPage`, 0 sans résultat). `excludeRoleKinds` : les fiches dont
  // le compte a un rôle de ces types n'en font pas partie (page et total) ; une fiche sans compte ou
  // sans rôle reste.
  findPage(
    query: ListEmployeesQuery,
    options?: { excludeRoleKinds?: RolesSqlInfer["kind"][] }
  ): Promise<{ rows: EmployeeRow[]; total: number; totalPage: number }>
  // Le trombinoscope : une page de fiches, triée par date de création (`orderBy: "createdAt"`, le défaut : la plus
  // récente d'abord, l'id départage) ou par rang du grade (`"rank"` : une fiche sans grade en dernier, puis nom, prénom
  // et id) ; la recherche porte sur le prénom, le nom et le téléphone. Même forme de retour que `findPage`.
  findTeamPage(
    query: ListTeamQuery
  ): Promise<{ rows: EmployeeRow[]; total: number; totalPage: number }>
  // Les secteurs de plusieurs fiches en une requête, par id de fiche. Une fiche sans secteur
  // n'y figure pas.
  findSectorsByEmployeeIds(ids: string[]): Promise<Record<string, string[]>>
  // Les zones de plusieurs fiches en une requête, par id de fiche (mêmes règles que `findZones`). Une fiche sans
  // zone n'y figure pas.
  findZonesByEmployeeIds(ids: string[]): Promise<Record<string, EmployeeZone[]>>
  // Les comptes qui ont au moins une session ouverte, avec le rang de leur rôle (null sans rôle) : ceux
  // que « Tout déconnecter » peut viser.
  // La fiche de chaque compte (`null` sans fiche) donne son nom, que le journal d'audit fige.
  findSignedInAccounts(): Promise<
    {
      userId: string
      role: Pick<RolesSqlInfer, "level" | "kind"> | null
      employee: { id: string; firstName: string; lastName: string } | null
    }[]
  >
  // Combien de comptes portent ce rôle (règle « dernier Admin »).
  countAccountsByRoleId(roleId: string): Promise<number>
  existsAccountByEmail(email: string): Promise<boolean>
  // L'historique des suspensions d'une fiche, la plus récente d'abord (en cours ou passées).
  findSuspensionsByEmployeeId(
    employeeId: string
  ): Promise<EmployeeSuspensionsSqlInfer[]>
}

// Ce repository n'écrit que la fiche : le compte de connexion (Better Auth) est créé, modifié et
// supprimé par `services.ts`, jamais ici.
export interface IEmployeesWriteRepository {
  // Champs que l'employé modifie lui-même sur sa fiche.
  updateProfile(
    employeeId: string,
    data: Pick<
      EmployeesSqlInsert,
      "firstName" | "lastName" | "birthDate" | "phone"
    >
  ): Promise<void>
  // Crée la fiche et ses secteurs en une transaction.
  create(
    data: Pick<
      EmployeesSqlInsert,
      | "userId"
      | "firstName"
      | "lastName"
      | "gender"
      | "birthDate"
      | "phone"
      | "iban"
    >,
    sectors: string[],
    zoneIds: string[]
  ): Promise<EmployeesSqlInfer>
  // Modifie la fiche ; `sectors` et `zoneIds` absents laissent les secteurs et l'affectation tels quels, un tableau
  // (même vide) les remplace. Une transaction.
  update(
    employeeId: string,
    data: EmployeesSqlUpdate,
    sectors?: string[],
    zoneIds?: string[]
  ): Promise<void>
  // Pose le média de la photo, ou la retire (`null`).
  setPhoto(employeeId: string, photoId: string | null): Promise<void>
  // Suppression douce : la fiche est archivée et perd son lien avec le compte.
  archive(employeeId: string): Promise<void>
  // Ajoute une suspension à l'historique de la fiche. Le service date toujours le début
  // (`startedAt`), même si la base saurait le faire ; `endedAt` vide : durée indéterminée.
  createSuspension(
    data: Pick<
      EmployeeSuspensionsSqlInsert,
      "employeeId" | "reason" | "endedAt"
    > & { startedAt: Date }
  ): Promise<EmployeeSuspensionsSqlInfer>
  // Met fin aux suspensions de la fiche qui courent encore à `at` (sans fin, ou fin postérieure à
  // `at`) : leur fin devient `at`. Sans suspension en cours, ne fait rien.
  endSuspensions(employeeId: string, at: Date): Promise<void>
}
