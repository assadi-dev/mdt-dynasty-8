import type { z } from "zod"

import {
  BadRequest,
  Conflict,
  Forbidden,
  NotFound,
} from "@/core/http/http-errors"
import { creationDates } from "@/core/dates"
import { toPaginated } from "@/core/params"
import type {
  EmployeeSuspensionsSqlInfer,
  EmployeesSqlInfer,
} from "@/db/schemas"
import type { CurrentUser } from "@/features/accounts/dto/schema"
import { AccountsServicesImpl } from "@/features/accounts/services"
import type { RecordAuditDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"
import { MediasServicesImpl } from "@/features/medias/services"
import type { Role } from "@/features/roles/dto/schema"
import type { Permission } from "@/features/roles/entities/permissions"
import type { RoleRef } from "@/features/roles/entities/services"
import { RolesServicesImpl } from "@/features/roles/services"
import { StorageServicesImpl } from "@/features/storage/services"
import { ZonesServicesImpl } from "@/features/zones/services"
import { auth } from "@/lib/auth"
import { ForbiddenError, ValidationError } from "@/lib/errors"
import { toEmployeeEmail, toEmployeeLogin } from "@/lib/employee-login"
import { toFullName } from "@/lib/full-name"
import { toMediaUrl } from "@/lib/media-url"
import { generateTemporaryPassword } from "@/lib/temporary-password"

import {
  EMPLOYEE_PHOTO_URL_EXPIRES,
  type Employee,
  type EmployeeProfile,
  type EmployeeSuspension,
  type EmployeeZone,
  type ManyEmployeesResult,
  type SuspendEmployee,
  type TeamMember,
  type UpdateEmployee,
} from "./dto/schema"
import { employeesValidator } from "./dto/validator"
import type { EmployeeRow, EmployeesSqlUpdate } from "./entities/repository"
import type { EmployeesServices } from "./entities/services"
import { EmployeesReadRepositoriesImpl } from "./repositories/read"
import { EmployeesWriteRepositoriesImpl } from "./repositories/write"

const EMPLOYEE_NOT_FOUND = "Employé introuvable."
const ROLE_NOT_FOUND = "Grade introuvable."
const ZONE_NOT_FOUND = "Une zone de l'affectation est introuvable."
const NO_ACCOUNT = "Cet employé n'a pas de compte de connexion."
const OWN_ACCOUNT =
  "Cette action ne vise pas votre propre compte : utilisez « Mon profil »."
const MEMBER_LEVEL = "Vous ne gérez que les membres de rang inférieur au vôtre."
const ROLE_LEVEL =
  "Vous ne pouvez attribuer qu'un grade de rang inférieur au vôtre, dont vous possédez les droits."
const LAST_ADMIN =
  "C'est le dernier Admin : il ne peut être ni supprimé ni rétrogradé."
const EMAIL_TAKEN = "Cet email est déjà utilisé."
const DELETE_FAILED = "La suppression a échoué."
const SUSPEND_FAILED = "La suspension a échoué."
const LIFT_FAILED = "La levée de la suspension a échoué."
const CHANGE_ROLE_FAILED = "L'attribution du grade a échoué."
const SET_ZONES_FAILED = "La modification de l'affectation a échoué."
const REVOKE_SESSIONS_FAILED = "La déconnexion a échoué."
const SELF_SUSPEND = "Vous ne pouvez pas vous suspendre vous-même."
const ALREADY_SUSPENDED = "Cet employé est déjà suspendu."
const NOT_SUSPENDED = "Cet employé n'est pas suspendu."

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

function profileFactory(
  row: EmployeesSqlInfer,
  sectors: string[],
  grade: string
): EmployeeProfile {
  return {
    firstName: row.firstName,
    lastName: row.lastName,
    gender: row.gender,
    birthDate: row.birthDate ?? "",
    phone: row.phone ?? "",
    grade,
    iban: row.iban ?? "",
    sectors,
    updatedAt: row.updatedAt,
  }
}

// « En cours » : débutée, et sans fin ou avec une fin pas encore atteinte. Même règle que
// `activeSuspension` (`database/drizzle/utils/suspensions.ts`), qui sert la liste, le hook de session
// et le contrôle des requêtes ; ici elle se lit sur une ligne déjà chargée.
function suspensionFactory(
  row: EmployeeSuspensionsSqlInfer,
  now = new Date()
): EmployeeSuspension {
  return {
    ...row,
    active: row.startedAt <= now && (row.endedAt === null || row.endedAt > now),
  }
}

// L'adresse signée de la photo : un calcul local (aucune requête au stockage). Une erreur est un
// stockage mal configuré : elle est journalisée, et l'employé s'affiche sans photo plutôt que de
// faire échouer la liste ou la fiche entière.
async function photoUrlFactory(photoKey: string | null) {
  if (!photoKey) return null
  try {
    const { url } = await StorageServicesImpl.presign({
      key: photoKey,
      operation: "download",
      expiresIn: EMPLOYEE_PHOTO_URL_EXPIRES,
    })
    return url
  } catch (error) {
    console.error(error)
    return null
  }
}

async function employeeFactory(
  row: EmployeeRow,
  sectors: string[],
  zones: EmployeeZone[]
): Promise<Employee> {
  const { employee, account } = row
  const photoUrl = await photoUrlFactory(row.photoKey)
  return {
    id: employee.id,
    firstName: employee.firstName,
    lastName: employee.lastName,
    gender: employee.gender,
    birthDate: employee.birthDate ?? "",
    phone: employee.phone ?? "",
    iban: employee.iban ?? "",
    sectors,
    zones,
    photoId: employee.photoId,
    photoUrl,
    account: account && {
      id: account.id,
      email: account.email,
      suspended: account.suspended,
      role: account.role,
    },
    createdAt: employee.createdAt,
    updatedAt: employee.updatedAt,
  }
}

// Ce que le trombinoscope montre d'un employé, et rien de plus.
async function teamMemberFactory(row: EmployeeRow): Promise<TeamMember> {
  const { employee, account } = row
  return {
    id: employee.id,
    firstName: employee.firstName,
    lastName: employee.lastName,
    phone: employee.phone ?? "",
    photoUrl: await photoUrlFactory(row.photoKey),
    role: account?.role ?? null,
  }
}

// Un champ vidé (`""`) veut dire « pas de valeur » (null en base) ; un champ absent n'est pas
// touché.
function updateFactory({
  birthDate,
  iban,
  ...fields
}: Omit<UpdateEmployee, "sectors" | "zoneIds">): EmployeesSqlUpdate {
  return {
    ...fields,
    ...(birthDate !== undefined && { birthDate: birthDate || null }),
    ...(iban !== undefined && { iban: iban || null }),
  }
}

// « Jean-Pierre Élodie » → « jean-pierre-elodie » : sans accent, en minuscules, les autres
// caractères devenant des tirets.
// Convention des comptes employés : `prenom.nom@<ACCOUNT_EMAIL_DOMAIN>`, domaine verrouillé
// (`lib/employee-login.ts`). L'identifiant saisi prime ; absent, il se déduit du nom.
function emailFactory(data: {
  login?: string
  firstName: string
  lastName: string
}) {
  const login = data.login ?? toEmployeeLogin(data)
  if (!login) {
    throw new BadRequest(
      "Impossible de déduire l'identifiant du nom : saisissez-le."
    )
  }
  return toEmployeeEmail(login)
}

// Un identifiant libre : aucun compte ne porte déjà cet email. Une seule règle pour `create` (qui la
// tient vraiment, la base garde son unicité) et `checkLogin` (qui la montre avant d'envoyer).
async function assertEmailAvailable(email: string) {
  if (await EmployeesReadRepositoriesImpl.existsAccountByEmail(email)) {
    throw new Conflict(EMAIL_TAKEN)
  }
}

// --- Droits ----------------------------------------------------------------------------------

// Les actions sur la fiche qui touchent aussi au compte demandent les deux permissions
// (`employee:delete` et `account:delete`…). Le rôle de l'acteur est celui de la session.
async function requireActor(...permissions: [Permission, ...Permission[]]) {
  const [first, ...others] = permissions
  const currentUser = await AccountsServicesImpl.requirePermission(first)
  const actorRole = currentUser.role
  if (!actorRole) throw new ForbiddenError(first)
  for (const permission of others) {
    if (!RolesServicesImpl.hasPermission(actorRole.permissions, permission)) {
      throw new ForbiddenError(permission)
    }
  }
  return { currentUser, actorRole }
}

// Un Admin gère tous les membres (le dernier Admin est protégé à part, `assertNotLastAdmin`) ;
// les autres ne gèrent que les rangs inférieurs au leur, quel que soit le `kind` du rôle : le
// Patron recrute des Employés (rôle par défaut) même s'il ne peut pas modifier ce rôle
// (`RolesServicesImpl.canManage`).
function canManageMember(actor: RoleRef, target: RoleRef) {
  if (actor.kind === "system") return true
  return target.kind !== "system" && target.level > actor.level
}

// Un employé sans compte, ou sans rôle, n'a pas de rang : la permission suffit.
function assertCanManage(actorRole: Role, row: EmployeeRow) {
  const target = row.account?.role
  if (target && !canManageMember(actorRole, target)) {
    throw new Forbidden(MEMBER_LEVEL)
  }
}

// On ne donne qu'un grade de rang inférieur, et seulement des droits qu'on possède.
function canAssign(actorRole: Role, role: Role) {
  return (
    canManageMember(actorRole, role) &&
    RolesServicesImpl.canGrant(actorRole, role.permissions)
  )
}

function assertCanAssign(actorRole: Role, role: Role) {
  if (!canAssign(actorRole, role)) throw new Forbidden(ROLE_LEVEL)
}

// Le dernier compte du rôle système ne disparaît pas et n'est pas rétrogradé, sinon plus personne
// ne gère l'application.
async function assertNotLastAdmin(role: { id: string; kind: Role["kind"] }) {
  if (
    role.kind === "system" &&
    (await EmployeesReadRepositoriesImpl.countAccountsByRoleId(role.id)) <= 1
  ) {
    throw new Conflict(LAST_ADMIN)
  }
}

function isSelf(currentUser: CurrentUser, row: EmployeeRow) {
  return row.account?.id === currentUser.id
}

function requireAccount(row: EmployeeRow) {
  if (!row.account) throw new Conflict(NO_ACCOUNT)
  return row.account
}

// --- Compte de connexion (Better Auth) ---------------------------------------------------------
// Appelé ici et non dans un repository : c'est le service qui orchestre fiche et compte (cf.
// `decisions/employes.md`). Pas de plugin admin : on passe par l'adapter interne, comme
// `accounts` (l'inscription publique est désactivée), avec le même hachage que la connexion.

// Crée l'utilisateur et son compte « credential » ; rend l'identifiant de l'utilisateur.
async function createLogin(
  data: { name: string; email: string; roleId: string },
  password: string
) {
  const ctx = await auth.$context
  const hash = await ctx.password.hash(password)
  const created = await ctx.internalAdapter.createUser(
    { ...data, emailVerified: true },
    { method: "admin" }
  )
  try {
    await ctx.internalAdapter.linkAccount({
      userId: created.id,
      providerId: "credential",
      accountId: created.id,
      password: hash,
    })
  } catch (error) {
    await ctx.internalAdapter.deleteUser(created.id)
    throw error
  }
  return created.id
}

// Supprime l'utilisateur, ses comptes et ses sessions.
async function deleteLogin(userId: string) {
  const ctx = await auth.$context
  await ctx.internalAdapter.deleteUser(userId)
}

// Remplace le mot de passe, puis ferme les sessions : comme une réinitialisation
// (`revokeSessionsOnPasswordReset`), l'ancien mot de passe ne garde rien d'ouvert.
async function changeLoginPassword(userId: string, password: string) {
  const ctx = await auth.$context
  const hash = await ctx.password.hash(password)
  if (await ctx.internalAdapter.findCredentialAccount(userId)) {
    await ctx.internalAdapter.updatePassword(userId, hash)
  } else {
    await ctx.internalAdapter.linkAccount({
      userId,
      providerId: "credential",
      accountId: userId,
      password: hash,
    })
  }
  await ctx.internalAdapter.deleteUserSessions(userId)
}

// `user.name` (le nom de la session) est le miroir « prénom nom » de la fiche.
async function renameLogin(userId: string, name: string) {
  const ctx = await auth.$context
  await ctx.internalAdapter.updateUser(userId, { name })
}

async function setLoginRole(userId: string, roleId: string) {
  const ctx = await auth.$context
  await ctx.internalAdapter.updateUser(userId, { roleId })
}

// Ferme les sessions ouvertes du compte. La suspension (la table `employee_suspensions`) coupe déjà
// l'accès : `accounts` refuse chaque requête d'un compte suspendu, session ouverte ou non, et le hook
// de session refuse la connexion. Fermer les sessions n'est donc qu'un nettoyage, au mieux : son échec
// ne fait pas échouer une suspension déjà posée (rejouée, elle répondrait « déjà suspendu »).
async function closeSessions(userId: string) {
  try {
    const ctx = await auth.$context
    await ctx.internalAdapter.deleteUserSessions(userId)
  } catch (error) {
    console.error(error)
  }
}

// --- Lecture -----------------------------------------------------------------------------------

async function requireEmployee(id: string) {
  const row = await EmployeesReadRepositoriesImpl.findById(id)
  if (!row) throw new NotFound(EMPLOYEE_NOT_FOUND)
  return row
}

async function loadEmployee(id: string) {
  const row = await requireEmployee(id)
  const [sectors, zones] = await Promise.all([
    EmployeesReadRepositoriesImpl.findSectors(id),
    EmployeesReadRepositoriesImpl.findZones(id),
  ])
  return employeeFactory(row, sectors, zones)
}

// Une zone inconnue (ou supprimée) dans le corps d'une requête est une erreur de saisie (400), pas une ressource
// introuvable (404). Passer par `ZonesServicesImpl` demande aussi `zone:read`.
async function assertZonesExist(zoneIds: string[]) {
  try {
    await Promise.all(zoneIds.map((id) => ZonesServicesImpl.getById(id)))
  } catch (error) {
    if (error instanceof NotFound) throw new BadRequest(ZONE_NOT_FOUND)
    throw error
  }
}

// Le fichier de l'ancienne photo, puis sa ligne `medias`. La nouvelle photo est déjà posée : un
// échec ici (stockage injoignable, fichier déjà absent) ne doit pas faire échouer la mise à jour,
// il laisse seulement un fichier orphelin sur S3, sans effet pour l'utilisateur.
async function discardPhoto(mediaId: string) {
  try {
    const media = await MediasServicesImpl.getById(mediaId)
    await MediasServicesImpl.deleteWithFileByKey(media.key)
  } catch {
    // Voir le commentaire de la fonction : le nettoyage est au mieux.
  }
}

// --- « Mon profil » ----------------------------------------------------------------------------

// Un compte est toujours rattaché à un employé (la création du compte crée sa fiche) : une
// fiche absente signale une donnée anormale (fiche supprimée à la main…), pas un cas normal.
async function findMyEmployee(currentUser: CurrentUser) {
  const row = await EmployeesReadRepositoriesImpl.findByUserId(currentUser.id)
  if (!row) {
    throw new NotFound("Aucune fiche employé n'est rattachée à ce compte.")
  }
  return row
}

async function loadProfile(currentUser: CurrentUser) {
  const row = await findMyEmployee(currentUser)
  const sectors = await EmployeesReadRepositoriesImpl.findSectors(row.id)
  // Le grade est le nom du rôle du compte : `currentUser.role` le porte déjà. Chaîne vide si
  // le compte n'a pas de rôle.
  return profileFactory(row, sectors, currentUser.role?.name ?? "")
}

type Actor = Awaited<ReturnType<typeof requireActor>>

// L'événement du journal d'audit pour une action d'un administrateur sur le **compte d'un autre** : l'acteur en est l'auteur, la cible
// est le compte (`userId`), nommé par sa fiche (« Prénom Nom », figé : sans lui, la ligne ne dit pas de qui il s'agit). Les actions
// qu'un titulaire fait sur son propre compte s'écrivent dans `accounts/` (`selfEventFactory`). Pas d'adresse e-mail, ni de mot de passe.
function accountEventFactory(
  authorId: string | null,
  action:
    "account.password-changed" | "account.sessions-revoked" | "account.deleted",
  account: { id: string },
  person: { firstName: string; lastName: string } | null,
  context?: Record<string, boolean>
): RecordAuditDto {
  return {
    authorId,
    action,
    targetId: account.id,
    targetLabel: person ? toFullName(person) : null,
    ...(context && { data: { context } }),
  }
}

// ---- Journal d'audit de la fiche (`decisions/historique-des-actions.md`, catégorie « équipe ») -------------------------------

// La fiche telle que le journal la compare : `source` est ce que `AUDIT_FIELDS.employee` lit (le grade en référence figée, l'affectation
// et les secteurs en listes, la photo en une liste d'un fichier). Jamais d'e-mail ni de mot de passe : le compte n'a pas de champ.
type AuditSnapshot = { employee: Employee; source: Record<string, unknown> }

// Le nom du fichier d'une photo, pour la figer dans le journal (données brutes : jamais son contenu) ; l'identifiant tient lieu de nom
// quand le média ne se lit plus.
async function auditPhotoName(mediaId: string) {
  try {
    return (await MediasServicesImpl.getById(mediaId)).originalName
  } catch {
    return mediaId
  }
}

async function auditSourceFactory(employee: Employee) {
  const role = employee.account?.role
  return {
    firstName: employee.firstName,
    lastName: employee.lastName,
    gender: employee.gender,
    birthDate: employee.birthDate,
    phone: employee.phone,
    iban: employee.iban,
    sectors: employee.sectors.map((name) => ({ id: name, name })),
    zoneIds: employee.zones.map(({ id, name }) => ({ id, name })),
    roleId: role ? { id: role.id, label: role.name } : null,
    photoId: employee.photoId
      ? [{ id: employee.photoId, name: await auditPhotoName(employee.photoId) }]
      : [],
  }
}

// Préparer une ligne du journal (relire une fiche, comparer) ne fait jamais échouer l'action : elle est déjà écrite. Une panne est
// consignée, la ligne manque.
async function auditSafely<T>(prepare: () => Promise<T>): Promise<T | null> {
  try {
    return await prepare()
  } catch (error) {
    console.error("[audit] Action non journalisée (préparation).", error)
    return null
  }
}

// L'avant d'une écriture sur la fiche : relue **avant** l'écriture (PostgreSQL ne rend pas l'ancienne ligne d'un `UPDATE … RETURNING`).
// Une fiche introuvable n'est pas une panne : l'écriture qui suit la refusera (`NotFound`), il n'y a alors rien à journaliser.
async function readForAudit(id: string): Promise<AuditSnapshot | null> {
  try {
    const employee = await loadEmployee(id)
    return { employee, source: await auditSourceFactory(employee) }
  } catch (error) {
    if (!(error instanceof NotFound)) {
      console.error("[audit] Action non journalisée (préparation).", error)
    }
    return null
  }
}

// L'événement du journal pour une fiche : « Prénom Nom » figé, son téléphone (et son ancien nom, en cas de renommage) cherchables.
function employeeEventFactory(
  authorId: string | null,
  action:
    | "employee.created"
    | "employee.updated"
    | "employee.deleted"
    | "employee.suspended"
    | "employee.suspension-lifted",
  employee: Pick<Employee, "id" | "firstName" | "lastName"> & {
    phone?: string | null
  },
  data?: RecordAuditDto["data"],
  formerName?: string
): RecordAuditDto {
  const label = toFullName(employee)
  return {
    authorId,
    action,
    targetId: employee.id,
    targetLabel: label,
    searchTerms: [
      employee.phone,
      formerName !== label ? formerName : undefined,
    ].filter((term): term is string => Boolean(term)),
    ...(data && { data }),
  }
}

// Le nom d'un grade, lu dans une référence figée `{ id, label }` de `changes` ; `null` sans grade.
function roleNameOf(reference: unknown) {
  return typeof reference === "object" &&
    reference !== null &&
    "label" in reference &&
    typeof reference.label === "string"
    ? reference.label
    : null
}

// `employee.updated` : ce qui a changé entre l'avant (lu avant l'écriture) et l'après (la fiche relue). **Rien** quand rien n'a changé
// (renvoyer les mêmes valeurs, attribuer le grade que l'employé a déjà). `null` aussi quand l'avant n'a pas pu être lu.
function updatedEvent(
  authorId: string | null,
  before: AuditSnapshot | null,
  after: Employee | (() => Promise<Employee>)
): Promise<RecordAuditDto | null> {
  return auditSafely(async () => {
    if (!before) return null
    const employee = typeof after === "function" ? await after() : after
    const changes = AuditServicesImpl.changes(
      "employee",
      before.source,
      await auditSourceFactory(employee)
    )
    if (changes.length === 0) return null
    // Un changement de grade : les identifiants sont dans `changes` (`from.id`, `to.id`), les **noms** sont aussi écrits en clair dans
    // le contexte (`previousRole`, `role`) : la liste en tire « Employé → Manageur » sans charger `changes`, et le nom reste lisible
    // quel que soit le sort du rôle (renommé, supprimé).
    const grade = changes.find((change) => change.field === "roleId")
    return employeeEventFactory(
      authorId,
      "employee.updated",
      employee,
      {
        changes,
        ...(grade &&
          "from" in grade && {
            context: {
              previousRole: roleNameOf(grade.from),
              role: roleNameOf(grade.to),
            },
          }),
      },
      toFullName(before.employee)
    )
  })
}

async function recordUpdate(
  authorId: string | null,
  before: AuditSnapshot | null,
  after: Employee | (() => Promise<Employee>)
) {
  const event = await updatedEvent(authorId, before, after)
  if (event) await AuditServicesImpl.record(event)
}

// Supprime un employé : son compte de connexion, puis sa fiche (archivée). Les droits de l'acteur
// sont déjà vérifiés (`requireActor`) ; les règles propres à cet employé le sont ici — c'est ce
// que `delete` applique une fois et `deleteMany` à chaque employé de la sélection.
async function deleteEmployee(
  { currentUser, actorRole }: Actor,
  id: string,
  events: RecordAuditDto[]
) {
  const row = await requireEmployee(id)
  // Se supprimer soi-même passe par « Mon profil › Préférences » (mot de passe redemandé).
  if (isSelf(currentUser, row)) throw new Conflict(OWN_ACCOUNT)
  assertCanManage(actorRole, row)

  // Une fiche **sans compte** : son archivage est un événement d'équipe (`employee.deleted`, l'instantané de la fiche). Avec un compte,
  // la suppression du compte (`account.deleted`) est la ligne du journal : la fiche archivée n'en ajoute pas une seconde. L'instantané
  // est lu avant l'archivage, la ligne n'est écrite qu'après.
  const before = row.account ? null : await readForAudit(row.employee.id)

  // Le compte part avant la fiche : s'il échoue, rien n'a changé ; si c'est la fiche, plus
  // personne ne peut se connecter et l'appel se rejoue (la fiche, déliée, n'a plus de compte
  // à supprimer).
  if (row.account) {
    if (row.account.role) await assertNotLastAdmin(row.account.role)
    await deleteLogin(row.account.id)
    // Le compte est supprimé : la ligne du journal est due, même si l'archivage de la fiche échoue ensuite. Une fiche sans compte
    // n'écrit rien ici (la suppression d'un employé est un événement d'équipe, pas de compte).
    events.push(
      accountEventFactory(
        currentUser.employeeId,
        "account.deleted",
        row.account,
        row.employee
      )
    )
  }
  await EmployeesWriteRepositoriesImpl.archive(row.employee.id)
  if (before) {
    // L'archivage est fait : préparer la ligne ne fait jamais échouer la suppression.
    const event = await auditSafely(async () =>
      employeeEventFactory(
        currentUser.employeeId,
        "employee.deleted",
        before.employee,
        { snapshot: AuditServicesImpl.values("employee", before.source) }
      )
    )
    if (event) events.push(event)
  }
}

// Suspend un employé : la suspension entre dans l'historique, datée de `startedAt` (absent :
// maintenant ; un jour passé date une décision déjà prise), jusqu'à `endedAt` (`null` : sans fin).
// Cette ligne **est** le blocage : le compte n'en porte aucune trace, la connexion et les requêtes
// la lisent. Ses sessions ouvertes sont ensuite fermées (nettoyage). Les droits de l'acteur sont déjà
// vérifiés (`requireActor`) ; les règles propres à cet employé le sont ici — c'est ce que `suspend`
// applique une fois et `suspendMany` à chacun.
async function suspendEmployee(
  { currentUser, actorRole }: Actor,
  id: string,
  { reason, startedAt, endedAt }: SuspendEmployee,
  events: RecordAuditDto[]
) {
  const row = await requireEmployee(id)
  const account = requireAccount(row)
  if (isSelf(currentUser, row)) throw new Conflict(SELF_SUSPEND)
  assertCanManage(actorRole, row)
  if (account.suspended) throw new Conflict(ALREADY_SUSPENDED)

  const start = startedAt ?? new Date()
  await EmployeesWriteRepositoriesImpl.createSuspension({
    employeeId: row.employee.id,
    reason,
    startedAt: start,
    endedAt,
  })
  // La suspension est posée : la ligne du journal est due, même si la fermeture des sessions échoue ensuite (`endedAt: null`,
  // sans fin).
  events.push(
    employeeEventFactory(
      currentUser.employeeId,
      "employee.suspended",
      row.employee,
      {
        context: {
          reason,
          startedAt: start.toISOString(),
          endedAt: endedAt ? endedAt.toISOString() : null,
        },
      }
    )
  )
  await closeSessions(account.id)
}

// Lève la suspension d'un employé avant son terme : la fin de la suspension en cours est ramenée à
// l'instant de l'appel, le compte se rouvre aussitôt. Rien d'autre à défaire : le compte ne porte
// aucun blocage.
async function liftSuspension(
  { currentUser, actorRole }: Actor,
  id: string,
  events: RecordAuditDto[]
) {
  const row = await requireEmployee(id)
  const account = requireAccount(row)
  assertCanManage(actorRole, row)
  if (!account.suspended) throw new Conflict(NOT_SUSPENDED)

  await EmployeesWriteRepositoriesImpl.endSuspensions(
    row.employee.id,
    new Date()
  )
  events.push(
    employeeEventFactory(
      currentUser.employeeId,
      "employee.suspension-lifted",
      row.employee
    )
  )
}

// Le grade (rôle du compte) donné à un employé. Les droits de l'acteur et le grade lui-même (il existe,
// l'acteur peut le donner) sont déjà vérifiés ; les règles propres à cet employé le sont ici — c'est ce
// que `changeRole` applique une fois et `changeRoleMany` à chacun. Un employé qui a déjà ce grade n'est
// pas une erreur : rien ne change.
async function changeEmployeeRole(
  { currentUser, actorRole }: Actor,
  id: string,
  role: Role
) {
  const row = await requireEmployee(id)
  const account = requireAccount(row)
  if (isSelf(currentUser, row)) throw new Conflict(OWN_ACCOUNT)
  assertCanManage(actorRole, row)
  if (role.id === account.role?.id) return
  if (account.role) await assertNotLastAdmin(account.role)

  await setLoginRole(account.id, role.id)
}

// L'affectation (les zones) d'un employé : `zoneIds` remplace l'actuelle, vide elle la retire. Les droits de l'acteur et
// l'existence des zones sont déjà vérifiés ; la règle de rang propre à cet employé l'est ici (la sienne est permise,
// comme `update`) — c'est ce que `setZonesMany` applique à chacun. Même écriture que `update` : seule l'affectation change.
async function setEmployeeZones(
  { currentUser, actorRole }: Actor,
  id: string,
  zoneIds: string[]
) {
  const row = await requireEmployee(id)
  if (!isSelf(currentUser, row)) assertCanManage(actorRole, row)
  await EmployeesWriteRepositoriesImpl.update(
    row.employee.id,
    {},
    undefined,
    zoneIds
  )
}

// Ferme toutes les sessions du compte d'un employé, sur tous ses appareils ; son mot de passe ne change
// pas. Les droits de l'acteur sont déjà vérifiés ; les règles propres à cet employé le sont ici — c'est
// ce que `revokeSessions` applique une fois et `revokeSessionsMany` à chacun.
async function revokeEmployeeSessions(
  { currentUser, actorRole }: Actor,
  id: string,
  events: RecordAuditDto[]
) {
  const row = await requireEmployee(id)
  const account = requireAccount(row)
  if (isSelf(currentUser, row)) throw new Conflict(OWN_ACCOUNT)
  assertCanManage(actorRole, row)

  const ctx = await auth.$context
  await ctx.internalAdapter.deleteUserSessions(account.id)
  events.push(
    accountEventFactory(
      currentUser.employeeId,
      "account.sessions-revoked",
      account,
      row.employee
    )
  )
}

// Le grade demandé : il existe, et l'acteur peut le donner. Vérifié une fois par demande.
async function requireAssignableRole(actorRole: Role, roleId: string) {
  const role = await RolesServicesImpl.getById(roleId)
  if (!role) throw new NotFound(ROLE_NOT_FOUND)
  assertCanAssign(actorRole, role)
  return role
}

// La raison, écrite pour l'utilisateur, d'un employé qu'une action multiple n'a pas traité : le
// message d'un refus de règle (introuvable, rang, dernier Admin, sa propre fiche, déjà suspendu, pas
// suspendu) ;
// pour une panne (Better Auth, base), `fallback`, rien de technique n'est montré, l'erreur est
// seulement journalisée.
function failureReason(error: unknown, fallback: string) {
  if (
    error instanceof NotFound ||
    error instanceof Conflict ||
    error instanceof Forbidden
  ) {
    return error.message
  }
  console.error(error)
  return fallback
}

export const EmployeesServicesImpl: EmployeesServices = {
  async getMyProfile() {
    const currentUser = await AccountsServicesImpl.requireUser()
    return loadProfile(currentUser)
  },

  // L'adresse de la photo de l'employé connecté, pour la carte de « Mon profil » et l'avatar du shell : `null` sans
  // photo (`photoId` vide, ou son média supprimé) ou sans fiche, l'interface affiche alors les initiales. C'est
  // l'adresse **stable** du fichier (`toMediaUrl`, servie sous session), pas une adresse signée qui expire en
  // une heure : le shell garde la sienne tant que la page reste ouverte. `user.image` (la table `user`) n'est ni
  // lu ni écrit : la fiche fait foi. Une seule lecture, par l'id de la fiche que la session porte déjà.
  async getMyPhotoUrl() {
    const currentUser = await AccountsServicesImpl.requireUser()
    if (!currentUser.employeeId) return null
    const row = await EmployeesReadRepositoriesImpl.findById(
      currentUser.employeeId
    )
    return row?.photoKey ? toMediaUrl(row.photoKey) : null
  },

  async updateMyProfile(dto) {
    const result = employeesValidator.validateUpdateMyProfile(dto)
    if (!result.success) throw new ValidationError(result.error)
    const currentUser = await AccountsServicesImpl.requireUser()
    const row = await findMyEmployee(currentUser)
    const before = await readForAudit(row.id)
    await EmployeesWriteRepositoriesImpl.updateProfile(row.id, {
      firstName: result.data.firstName,
      lastName: result.data.lastName,
      // Facultative : vide = pas de date.
      birthDate: result.data.birthDate || null,
      phone: result.data.phone,
    })
    // `user.name` (nom de la session Better Auth) suit la fiche : « prénom nom ». Deux écritures
    // sans transaction commune ; si la seconde échoue, la fiche est déjà à jour (c'est elle qui
    // fait foi à l'affichage) et un nouvel enregistrement resynchronise le compte.
    await AccountsServicesImpl.syncMyAccountName({
      firstName: result.data.firstName,
      lastName: result.data.lastName,
    })
    // Sa propre fiche : il en est l'auteur. Rien n'est écrit si rien n'a changé.
    await recordUpdate(currentUser.employeeId, before, () =>
      loadEmployee(row.id)
    )
    return loadProfile(currentUser)
  },

  // --- Gestion des employés ---

  async getById(id) {
    await AccountsServicesImpl.requirePermission("employee:read")
    return loadEmployee(unwrap(employeesValidator.validateId(id)))
  },

  async collections(query = {}) {
    await AccountsServicesImpl.requirePermission("employee:read")
    const params = unwrap(employeesValidator.validateList(query))
    // Les comptes du rôle système (Admin) ne sont pas des membres de l'équipe : la liste ne les montre
    // pas, quel que soit l'utilisateur (décision du 31/10/2026).
    const { rows, total } = await EmployeesReadRepositoriesImpl.findPage(
      params,
      { excludeRoleKinds: ["system"] }
    )
    const ids = rows.map((row) => row.employee.id)
    const [sectors, zones] = await Promise.all([
      EmployeesReadRepositoriesImpl.findSectorsByEmployeeIds(ids),
      EmployeesReadRepositoriesImpl.findZonesByEmployeeIds(ids),
    ])
    return toPaginated(
      await Promise.all(
        rows.map((row) =>
          employeeFactory(
            row,
            sectors[row.employee.id] ?? [],
            zones[row.employee.id] ?? []
          )
        )
      ),
      total,
      params
    )
  },

  async team(query = {}) {
    await AccountsServicesImpl.requireUser()
    const params = unwrap(employeesValidator.validateTeamList(query))
    const { rows, total } =
      await EmployeesReadRepositoriesImpl.findTeamPage(params)
    return toPaginated(
      await Promise.all(rows.map(teamMemberFactory)),
      total,
      params
    )
  },

  async grades() {
    // La page Comptes en a aussi besoin (filtre « Rôle », « Attribuer un grade ») : `account:read`
    // suffit, sans `employee:read`.
    const { role: actorRole } = await AccountsServicesImpl.requireUser()
    const granted = actorRole?.permissions ?? []
    if (
      !RolesServicesImpl.hasPermission(granted, "employee:read") &&
      !RolesServicesImpl.hasPermission(granted, "account:read")
    ) {
      throw new ForbiddenError("employee:read")
    }
    const roles = await RolesServicesImpl.list()
    return roles.map((role) => ({
      id: role.id,
      name: role.name,
      level: role.level,
      kind: role.kind,
      // Même règle que la création : le formulaire ne propose que ces grades-là.
      assignable: actorRole !== null && canAssign(actorRole, role),
    }))
  },

  async create(dto) {
    const { currentUser, actorRole } = await requireActor(
      "employee:create",
      "account:create"
    )
    const data = unwrap(employeesValidator.validateCreate(dto))
    const role = await RolesServicesImpl.getById(data.roleId)
    if (!role) throw new NotFound(ROLE_NOT_FOUND)
    assertCanAssign(actorRole, role)
    await assertZonesExist(data.zoneIds)

    const email = emailFactory(data)
    await assertEmailAvailable(email)

    // Le compte d'abord : la fiche en porte l'identifiant. Si la fiche échoue, on défait le
    // compte pour ne pas laisser un login sans fiche.
    const password = data.password ?? generateTemporaryPassword()
    const userId = await createLogin(
      { name: toFullName(data), email, roleId: role.id },
      password
    )
    let employeeId: string
    try {
      const created = await EmployeesWriteRepositoriesImpl.create(
        {
          userId,
          firstName: data.firstName,
          lastName: data.lastName,
          gender: data.gender,
          birthDate: data.birthDate || null,
          phone: data.phone,
          iban: data.iban || null,
          ...creationDates(data.createdAt),
        },
        data.sectors,
        data.zoneIds
      )
      employeeId = created.id
    } catch (error) {
      await deleteLogin(userId)
      throw error
    }
    const employee = await loadEmployee(employeeId)
    // La fiche et son compte naissent ensemble : une seule ligne, la saisie de la fiche (jamais l'e-mail ni le mot de passe).
    await auditSafely(async () =>
      AuditServicesImpl.record(
        employeeEventFactory(
          currentUser.employeeId,
          "employee.created",
          employee,
          {
            input: AuditServicesImpl.values(
              "employee",
              await auditSourceFactory(employee)
            ),
          }
        )
      )
    )
    return { employee, temporaryPassword: data.password ? null : password }
  },

  async checkLogin(dto) {
    await requireActor("employee:create", "account:create")
    const { login } = unwrap(employeesValidator.validateCheckLogin(dto))
    const email = toEmployeeEmail(login)
    await assertEmailAvailable(email)
    return { email }
  },

  async update(id, dto) {
    const { currentUser, actorRole } = await requireActor("employee:update")
    const employeeId = unwrap(employeesValidator.validateId(id))
    const { sectors, zoneIds, ...fields } = unwrap(
      employeesValidator.validateUpdate(dto)
    )
    const row = await requireEmployee(employeeId)
    if (!isSelf(currentUser, row)) assertCanManage(actorRole, row)
    if (zoneIds) await assertZonesExist(zoneIds)

    // L'avant, relu avant l'écriture : le journal écrit ce qui a changé.
    const before = await readForAudit(employeeId)
    await EmployeesWriteRepositoriesImpl.update(
      employeeId,
      updateFactory(fields),
      sectors,
      zoneIds
    )
    // Le nom du compte suit la fiche. Deux écritures sans transaction commune : la fiche, qui
    // fait foi à l'affichage, est écrite d'abord ; un nouvel enregistrement resynchronise.
    if (
      row.account &&
      (fields.firstName !== undefined || fields.lastName !== undefined)
    ) {
      await renameLogin(
        row.account.id,
        toFullName({
          firstName: fields.firstName ?? row.employee.firstName,
          lastName: fields.lastName ?? row.employee.lastName,
        })
      )
    }
    const employee = await loadEmployee(employeeId)
    await recordUpdate(currentUser.employeeId, before, employee)
    return employee
  },

  async delete(id) {
    const actor = await requireActor("employee:delete", "account:delete")
    const events: RecordAuditDto[] = []
    try {
      await deleteEmployee(
        actor,
        unwrap(employeesValidator.validateId(id)),
        events
      )
    } finally {
      // Le journal reçoit ce qui a été fait, même si l'archivage de la fiche a échoué après la suppression du compte.
      await AuditServicesImpl.recordMany(events)
    }
  },

  async deleteMany(dto) {
    const actor = await requireActor("employee:delete", "account:delete")
    const { ids } = unwrap(employeesValidator.validateDeleteMany(dto))
    const result: ManyEmployeesResult = { success: [], fail: [] }
    const events: RecordAuditDto[] = []
    // Un par un : « dernier Admin » compte les comptes restants, il doit voir ceux déjà supprimés.
    for (const id of ids) {
      try {
        await deleteEmployee(actor, id, events)
        result.success.push(id)
      } catch (error) {
        result.fail.push({ id, reason: failureReason(error, DELETE_FAILED) })
      }
    }
    // Une ligne par compte réellement supprimé, en un lot.
    await AuditServicesImpl.recordMany(events)
    return result
  },

  async changePassword(id) {
    const { currentUser, actorRole } = await requireActor(
      "account:reset-password"
    )
    const row = await requireEmployee(unwrap(employeesValidator.validateId(id)))
    const account = requireAccount(row)
    if (isSelf(currentUser, row)) throw new Conflict(OWN_ACCOUNT)
    assertCanManage(actorRole, row)

    const temporaryPassword = generateTemporaryPassword()
    await changeLoginPassword(account.id, temporaryPassword)
    // `temporary` : le mot de passe a été généré par l'administrateur (le journal ne garde jamais le mot de passe lui-même).
    await AuditServicesImpl.record(
      accountEventFactory(
        currentUser.employeeId,
        "account.password-changed",
        account,
        row.employee,
        { temporary: true }
      )
    )
    return { temporaryPassword }
  },

  async revokeAllSessions() {
    const { currentUser, actorRole } = await requireActor(
      "account:revoke-sessions"
    )
    const accounts = await EmployeesReadRepositoriesImpl.findSignedInAccounts()
    // Même règle de rang que pour un seul compte ; un compte sans rôle n'a pas de rang.
    const targets = accounts.filter(
      ({ userId, role }) =>
        userId !== currentUser.id && (!role || canManageMember(actorRole, role))
    )
    const ctx = await auth.$context
    const events: RecordAuditDto[] = []
    for (const { userId, employee } of targets) {
      await ctx.internalAdapter.deleteUserSessions(userId)
      events.push(
        accountEventFactory(
          currentUser.employeeId,
          "account.sessions-revoked",
          { id: userId },
          employee
        )
      )
    }
    // Une ligne par compte déconnecté, en un lot : « 12 comptes déconnectés » se lit en une ligne dépliable.
    await AuditServicesImpl.recordMany(events)
    return { count: targets.length }
  },

  async revokeSessions(id) {
    const actor = await requireActor("account:revoke-sessions")
    const events: RecordAuditDto[] = []
    await revokeEmployeeSessions(
      actor,
      unwrap(employeesValidator.validateId(id)),
      events
    )
    await AuditServicesImpl.recordMany(events)
  },

  async revokeSessionsMany(dto) {
    const actor = await requireActor("account:revoke-sessions")
    const { ids } = unwrap(employeesValidator.validateRevokeSessionsMany(dto))
    const result: ManyEmployeesResult = { success: [], fail: [] }
    const events: RecordAuditDto[] = []
    // Un par un, dans l'ordre : même parcours que `suspendMany`.
    for (const id of ids) {
      try {
        await revokeEmployeeSessions(actor, id, events)
        result.success.push(id)
      } catch (error) {
        result.fail.push({
          id,
          reason: failureReason(error, REVOKE_SESSIONS_FAILED),
        })
      }
    }
    // Une ligne par compte déconnecté, en un lot.
    await AuditServicesImpl.recordMany(events)
    return result
  },

  // Trois cas (02/11/2026) : l'employé change **sa propre** photo sans aucune permission (« Mon profil ») ;
  // tout autre employé demande `employee:update-photo` (que `employee:*` accorde aussi : les contrôles totaux
  // sont dépliés à la lecture) et ne se gère que de rang inférieur ; le rôle système a tout le catalogue et gère
  // tous les rangs.
  async updatePhoto(id, dto) {
    const currentUser = await AccountsServicesImpl.requireUser()
    const employeeId = unwrap(employeesValidator.validateId(id))
    const { photoId } = unwrap(employeesValidator.validateUpdatePhoto(dto))
    const row = await requireEmployee(employeeId)
    if (!isSelf(currentUser, row)) {
      const { actorRole } = await requireActor("employee:update-photo")
      assertCanManage(actorRole, row)
    }

    const previousPhotoId = row.employee.photoId
    if (photoId === previousPhotoId) return loadEmployee(employeeId)
    if (photoId) {
      const media = await MediasServicesImpl.getById(photoId)
      if (!media.mimetype.startsWith("image/")) {
        throw new BadRequest("Le fichier doit être une image.")
      }
    }
    // L'avant, relu avant l'écriture : le nom de l'ancienne photo s'y lit encore (son fichier est retiré ensuite).
    const before = await readForAudit(employeeId)
    await EmployeesWriteRepositoriesImpl.setPhoto(employeeId, photoId)
    if (previousPhotoId) await discardPhoto(previousPhotoId)
    const employee = await loadEmployee(employeeId)
    await recordUpdate(currentUser.employeeId, before, employee)
    return employee
  },

  async changeRole(id, dto) {
    const actor = await requireActor("account:assign-role")
    const employeeId = unwrap(employeesValidator.validateId(id))
    const { roleId } = unwrap(employeesValidator.validateChangeRole(dto))
    const row = await requireEmployee(employeeId)
    requireAccount(row)
    if (isSelf(actor.currentUser, row)) throw new Conflict(OWN_ACCOUNT)
    assertCanManage(actor.actorRole, row)

    const role = await requireAssignableRole(actor.actorRole, roleId)
    const before = await readForAudit(employeeId)
    await changeEmployeeRole(actor, employeeId, role)
    const employee = await loadEmployee(employeeId)
    // Le grade est un champ de la fiche : ancien et nouveau grade. Rien si l'employé avait déjà ce grade.
    await recordUpdate(actor.currentUser.employeeId, before, employee)
    return employee
  },

  async changeRoleMany(dto) {
    const actor = await requireActor("account:assign-role")
    const { ids, roleId } = unwrap(
      employeesValidator.validateChangeRoleMany(dto)
    )
    // Le grade est le même pour tous : vérifié une fois, il refuse toute la demande.
    const role = await requireAssignableRole(actor.actorRole, roleId)
    const result: ManyEmployeesResult = { success: [], fail: [] }
    const events: RecordAuditDto[] = []
    // Un par un, dans l'ordre : « dernier Admin » doit voir les rétrogradations précédentes.
    for (const id of ids) {
      try {
        const before = await readForAudit(id)
        await changeEmployeeRole(actor, id, role)
        result.success.push(id)
        const event = await updatedEvent(
          actor.currentUser.employeeId,
          before,
          () => loadEmployee(id)
        )
        if (event) events.push(event)
      } catch (error) {
        result.fail.push({
          id,
          reason: failureReason(error, CHANGE_ROLE_FAILED),
        })
      }
    }
    // Une ligne par employé dont le grade a changé, en un lot.
    await AuditServicesImpl.recordMany(events)
    return result
  },

  async setZonesMany(dto) {
    const actor = await requireActor("employee:update")
    const { ids, zoneIds } = unwrap(
      employeesValidator.validateSetZonesMany(dto)
    )
    // Les zones sont les mêmes pour tous : vérifiées une fois, une zone inconnue refuse toute la demande.
    await assertZonesExist(zoneIds)
    const result: ManyEmployeesResult = { success: [], fail: [] }
    const events: RecordAuditDto[] = []
    // Un par un, dans l'ordre : même parcours que `changeRoleMany`.
    for (const id of ids) {
      try {
        const before = await readForAudit(id)
        await setEmployeeZones(actor, id, zoneIds)
        result.success.push(id)
        const event = await updatedEvent(
          actor.currentUser.employeeId,
          before,
          () => loadEmployee(id)
        )
        if (event) events.push(event)
      } catch (error) {
        result.fail.push({ id, reason: failureReason(error, SET_ZONES_FAILED) })
      }
    }
    // Une ligne par employé dont l'affectation a changé, en un lot.
    await AuditServicesImpl.recordMany(events)
    return result
  },

  async suspend(id, dto) {
    const actor = await requireActor("account:suspend")
    const employeeId = unwrap(employeesValidator.validateId(id))
    const data = unwrap(employeesValidator.validateSuspend(dto))
    const events: RecordAuditDto[] = []
    try {
      await suspendEmployee(actor, employeeId, data, events)
    } finally {
      // La suspension posée est journalisée même si la fermeture des sessions a échoué ensuite.
      await AuditServicesImpl.recordMany(events)
    }
    return loadEmployee(employeeId)
  },

  async suspendMany(dto) {
    const actor = await requireActor("account:suspend")
    const { ids, ...suspension } = unwrap(
      employeesValidator.validateSuspendMany(dto)
    )
    const result: ManyEmployeesResult = { success: [], fail: [] }
    const events: RecordAuditDto[] = []
    // Un par un, dans l'ordre : même parcours que `deleteMany`.
    for (const id of ids) {
      try {
        await suspendEmployee(actor, id, suspension, events)
        result.success.push(id)
      } catch (error) {
        result.fail.push({ id, reason: failureReason(error, SUSPEND_FAILED) })
      }
    }
    // Une ligne par suspension réellement posée, en un lot.
    await AuditServicesImpl.recordMany(events)
    return result
  },

  async lift(id) {
    const actor = await requireActor("account:unsuspend")
    const employeeId = unwrap(employeesValidator.validateId(id))
    const events: RecordAuditDto[] = []
    await liftSuspension(actor, employeeId, events)
    await AuditServicesImpl.recordMany(events)
    return loadEmployee(employeeId)
  },

  async liftMany(dto) {
    const actor = await requireActor("account:unsuspend")
    const { ids } = unwrap(employeesValidator.validateLiftMany(dto))
    const result: ManyEmployeesResult = { success: [], fail: [] }
    const events: RecordAuditDto[] = []
    // Un par un, dans l'ordre : même parcours que `deleteMany` et `suspendMany`.
    for (const id of ids) {
      try {
        await liftSuspension(actor, id, events)
        result.success.push(id)
      } catch (error) {
        result.fail.push({ id, reason: failureReason(error, LIFT_FAILED) })
      }
    }
    // Une ligne par suspension réellement levée, en un lot.
    await AuditServicesImpl.recordMany(events)
    return result
  },

  async suspensions(id) {
    await AccountsServicesImpl.requirePermission("employee:read")
    const employeeId = unwrap(employeesValidator.validateId(id))
    await requireEmployee(employeeId)
    const now = new Date()
    const rows =
      await EmployeesReadRepositoriesImpl.findSuspensionsByEmployeeId(
        employeeId
      )
    return rows.map((row) => suspensionFactory(row, now))
  },
}
