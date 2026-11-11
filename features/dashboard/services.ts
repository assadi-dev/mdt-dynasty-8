import type { CurrentUser } from "@/features/accounts/dto/schema"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"
import { ValidationError } from "@/lib/errors"

import {
  LATEST_TRANSACTIONS_LIMIT,
  TOP_CONTRIBUTORS_LIMIT,
  type DashboardKpis,
  type DashboardKpisQuery,
  type DashboardSummary,
  type LatestTransaction,
  type RevenueByTransactionType,
  type RevenueByZone,
  type TopContributor,
  type WeekdayActivity,
} from "./dto/schema"
import { dashboardValidator } from "./dto/validator"
import type {
  ContractRow,
  DashboardPeriod,
  DashboardScope,
  PropertyRow,
  SellerRow,
  TransactionTypeRow,
  ZoneContractRow,
  ZoneRow,
} from "./entities/repository"
import type { DashboardServices } from "./entities/services"
import { DashboardReadRepositoriesImpl } from "./repositories/read"

const MS_PER_DAY = 24 * 60 * 60 * 1000

// Bornes d'une fenêtre sans début ou sans fin : « depuis toujours », « jusqu'à maintenant ».
const EPOCH = new Date(0)
const FAR_FUTURE = new Date(8.64e15)

// Le lundi, à minuit, de la semaine de `now` (heure du serveur).
function weekStartFactory(now: Date) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}

// « 2026-09-14 », en heure du serveur (`toISOString` donnerait la date UTC, parfois la veille).
function isoDateFactory(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

// Minuit, heure du serveur, du jour « AAAA-MM-JJ » (déjà validé), décalé de `offsetDays` jours.
function dayStartFactory(day: string, offsetDays = 0) {
  const [year, month, date] = day.split("-").map(Number)
  return new Date(year, month - 1, date + offsetDays)
}

// La période demandée : `from` à minuit, et `to` jusqu'à la fin de son jour (donc le lendemain à minuit, exclu).
function periodFactory(query: DashboardKpisQuery): DashboardPeriod {
  return {
    from: query.from ? dayStartFactory(query.from) : null,
    to: query.to ? dayStartFactory(query.to, 1) : null,
  }
}

// De quelles transactions on parle : sans le droit « stats équipe », chacun ne voit que ses propres ventes.
function scopeFactory(user: CurrentUser): DashboardScope {
  return RolesServicesImpl.hasPermission(
    user.role?.permissions ?? [],
    "dashboard:read-team-stats"
  )
    ? { kind: "team" }
    : { kind: "own", sellerId: user.employeeId }
}

// Combien de fois le contrat a été payé dans la fenêtre [from, to) (cf. `decisions/statistiques-revenus.md`).
//  - Une vente est payée une fois, à sa conclusion.
//  - Une location est payée dès sa création, puis à chaque jour entier écoulé : aux instants `début + k jours`,
//    de k = 0 jusqu'au dernier jour entier avant sa fin (ou avant `now` si elle court).
// On compte depuis les dates du contrat, pas depuis `accumulatedTotal` : ce cumul n'avance que par le cron, et
// il ne dit rien d'une période.
function chargesBetween(
  contract: ContractRow,
  from: Date,
  to: Date,
  now: Date
) {
  const start = contract.startedAt.getTime()
  if (start > now.getTime()) return 0
  if (contract.commercialMode === "sale") {
    return start >= from.getTime() && start < to.getTime() ? 1 : 0
  }
  const end = Math.min((contract.endedAt ?? now).getTime(), now.getTime())
  const lastDay = Math.floor((end - start) / MS_PER_DAY)
  const firstInWindow = Math.max(
    0,
    Math.ceil((from.getTime() - start) / MS_PER_DAY)
  )
  const lastInWindow = Math.min(
    lastDay,
    Math.ceil((to.getTime() - start) / MS_PER_DAY) - 1
  )
  return Math.max(0, lastInWindow - firstInWindow + 1)
}

function revenueBetween(
  contracts: readonly ContractRow[],
  from: Date,
  to: Date,
  now: Date
) {
  return contracts.reduce(
    (sum, contract) =>
      sum + contract.total * chargesBetween(contract, from, to, now),
    0
  )
}

// Les clients des contrats donnés, chacun compté une fois ; `atSince` : ceux dont un contrat avait déjà commencé
// avant `since`.
function contractClientsFactory(
  contracts: readonly ContractRow[],
  since: Date
) {
  const all = new Set(contracts.map((contract) => contract.clientId))
  const atSince = new Set(
    contracts
      .filter((contract) => contract.startedAt < since)
      .map((contract) => contract.clientId)
  )
  return { total: all.size, atSince: atSince.size }
}

const rateFactory = (gained: number, before: number) =>
  before > 0 ? gained / before : 0

function summaryFactory(input: {
  contracts: readonly ContractRow[]
  clients: { total: number; atSince: number }
  since: Date
  now: Date
}): DashboardSummary {
  const { contracts, clients, since, now } = input
  const total = revenueBetween(contracts, EPOCH, FAR_FUTURE, now)
  const deltaAmount = revenueBetween(contracts, since, FAR_FUTURE, now)
  const countOf = (mode: ContractRow["commercialMode"]) =>
    contracts.filter((contract) => contract.commercialMode === mode).length

  return {
    revenue: {
      total,
      deltaAmount,
      deltaRate: rateFactory(deltaAmount, total - deltaAmount),
      since: isoDateFactory(since),
    },
    rentals: countOf("rental"),
    sales: countOf("sale"),
    clients: {
      total: clients.total,
      deltaRate: rateFactory(clients.total - clients.atSince, clients.atSince),
    },
  }
}

// Le chiffre d'affaires de chaque type sur les contrats donnés, dans l'ordre du repository. Un type supprimé
// n'apparaît que s'il a rapporté quelque chose.
function revenueByTransactionTypeFactory(input: {
  contracts: readonly ContractRow[]
  types: readonly TransactionTypeRow[]
  now: Date
}): RevenueByTransactionType {
  const { contracts, types, now } = input
  return {
    types: types
      .map((type) => ({
        transactionTypeId: type.id,
        name: type.name,
        commercialMode: type.commercialMode,
        amount: revenueBetween(
          contracts.filter(
            (contract) => contract.transactionTypeId === type.id
          ),
          EPOCH,
          FAR_FUTURE,
          now
        ),
        deleted: type.deletedAt !== null,
      }))
      .filter((type) => !type.deleted || type.amount > 0)
      .map(({ deleted: _deleted, ...type }) => type),
  }
}

// Le chiffre d'affaires de chaque secteur, dans l'ordre du repository : le revenu de ses contrats, calculé comme le
// revenu total (`revenueBetween`, dès le début des temps jusqu'à maintenant). Un secteur sans contrat reste dans la
// liste, à 0 ; un secteur supprimé n'y figure que s'il a rapporté quelque chose.
function revenueByZoneFactory(input: {
  contracts: readonly ZoneContractRow[]
  zones: readonly ZoneRow[]
  now: Date
}): RevenueByZone {
  const { contracts, zones, now } = input
  const byZone = Map.groupBy(contracts, (contract) => contract.zoneId)
  return {
    zones: zones
      .map((zone) => ({
        zoneId: zone.id,
        name: zone.name,
        amount: revenueBetween(
          byZone.get(zone.id) ?? [],
          EPOCH,
          FAR_FUTURE,
          now
        ),
        deleted: zone.deletedAt !== null,
      }))
      .filter((zone) => !zone.deleted || zone.amount > 0)
      .map(({ deleted: _deleted, ...zone }) => zone),
  }
}

// Les contrats retenus qui ont commencé chaque jour de la semaine, du lundi (0) au dimanche (6), à l'heure du serveur,
// avec ce qu'ils ont rapporté jusqu'à maintenant (locations et ventes à part).
function activityByWeekdayFactory(
  contracts: readonly ContractRow[],
  now: Date
): WeekdayActivity[] {
  const byWeekday = Map.groupBy(
    contracts,
    (contract) => (contract.startedAt.getDay() + 6) % 7
  )
  return Array.from({ length: 7 }, (_, weekday) => {
    const day = byWeekday.get(weekday) ?? []
    const rentals = day.filter((c) => c.commercialMode === "rental")
    const sales = day.filter((c) => c.commercialMode === "sale")
    return {
      weekday,
      rentals: rentals.length,
      sales: sales.length,
      rentalsAmount: revenueBetween(rentals, EPOCH, FAR_FUTURE, now),
      salesAmount: revenueBetween(sales, EPOCH, FAR_FUTURE, now),
    }
  })
}

// Le classement des vendeurs : le revenu de leurs contrats retenus, du plus gros au plus petit (à égalité, le plus
// de contrats, puis l'identifiant, pour un ordre stable). Seuls les `TOP_CONTRIBUTORS_LIMIT` premiers sont gardés.
type Contribution = Pick<
  TopContributor,
  "employeeId" | "rentals" | "sales" | "amount"
>

function contributionsFactory(
  contracts: readonly ContractRow[],
  now: Date
): Contribution[] {
  const bySeller = Map.groupBy(contracts, (contract) => contract.sellerId)
  return [...bySeller]
    .map(([employeeId, sellerContracts]) => ({
      employeeId,
      rentals: sellerContracts.filter((c) => c.commercialMode === "rental")
        .length,
      sales: sellerContracts.filter((c) => c.commercialMode === "sale").length,
      amount: revenueBetween(sellerContracts, EPOCH, FAR_FUTURE, now),
    }))
    .sort(
      (a, b) =>
        b.amount - a.amount ||
        b.rentals + b.sales - (a.rentals + a.sales) ||
        a.employeeId.localeCompare(b.employeeId)
    )
    .slice(0, TOP_CONTRIBUTORS_LIMIT)
}

function topContributorsFactory(
  contributions: readonly Contribution[],
  sellers: readonly SellerRow[]
): TopContributor[] {
  const byId = new Map(sellers.map((seller) => [seller.id, seller]))
  return contributions.flatMap((contribution) => {
    const seller = byId.get(contribution.employeeId)
    return seller
      ? [
          {
            ...contribution,
            firstName: seller.firstName,
            lastName: seller.lastName,
          },
        ]
      : []
  })
}

// Les contrats retenus les plus récents d'abord (à égalité d'instant, l'identifiant départage).
function latestContractsFactory(contracts: readonly ContractRow[]) {
  return [...contracts]
    .sort(
      (a, b) =>
        b.startedAt.getTime() - a.startedAt.getTime() ||
        b.transactionId.localeCompare(a.transactionId)
    )
    .slice(0, LATEST_TRANSACTIONS_LIMIT)
}

function latestTransactionsFactory(
  latest: readonly ContractRow[],
  properties: readonly PropertyRow[],
  types: readonly TransactionTypeRow[]
): LatestTransaction[] {
  const propertyById = new Map(
    properties.map((property) => [property.id, property])
  )
  const typeById = new Map(types.map((type) => [type.id, type]))
  return latest.flatMap((contract) => {
    const property = propertyById.get(contract.propertyId)
    const type = typeById.get(contract.transactionTypeId)
    return property && type
      ? [
          {
            transactionId: contract.transactionId,
            propertyName: property.name,
            propertyTypeName: property.typeName,
            transactionTypeName: type.name,
            commercialMode: contract.commercialMode,
            total: contract.total,
            startedAt: contract.startedAt,
          },
        ]
      : []
  })
}

export const DashboardServicesImpl: DashboardServices = {
  async kpis(query = {}, now = new Date()) {
    // Session seulement : pas de `dashboard:read`, tous les rôles lisent les indicateurs.
    const user = await AccountsServicesImpl.requireUser()
    const parsed = dashboardValidator.validateKpis(query)
    if (!parsed.success) throw new ValidationError(parsed.error)
    const period = periodFactory(parsed.data)

    const scope = scopeFactory(user)

    // Les clients de toute l'agence se lisent dans leur table, mais seulement sans période : « les clients
    // d'une période » n'a de sens que par leurs contrats.
    const agencyClients =
      scope.kind === "team" && period.from === null && period.to === null

    const since = weekStartFactory(now)
    const [contracts, types, clients] = await Promise.all([
      DashboardReadRepositoriesImpl.findContracts(scope, period),
      DashboardReadRepositoriesImpl.findTransactionTypes(),
      agencyClients ? DashboardReadRepositoriesImpl.countClients(since) : null,
    ])

    // Les noms ne se lisent que pour les vendeurs du classement et les biens des dernières opérations : une
    // poignée de lignes, quel que soit le nombre de contrats.
    const contributions = contributionsFactory(contracts, now)
    const latest = latestContractsFactory(contracts)
    const [sellers, properties] = await Promise.all([
      DashboardReadRepositoriesImpl.findSellers(
        contributions.map((contribution) => contribution.employeeId)
      ),
      DashboardReadRepositoriesImpl.findProperties(
        latest.map((contract) => contract.propertyId)
      ),
    ])

    const kpis: DashboardKpis = {
      summary: summaryFactory({
        contracts,
        clients: clients ?? contractClientsFactory(contracts, since),
        since,
        now,
      }),
      revenueByTransactionType: revenueByTransactionTypeFactory({
        contracts,
        types,
        now,
      }),
      activityByWeekday: activityByWeekdayFactory(contracts, now),
      topContributors: topContributorsFactory(contributions, sellers),
      latestTransactions: latestTransactionsFactory(latest, properties, types),
    }
    return kpis
  },

  async revenueByZone(query = {}, now = new Date()) {
    // Session seulement, comme `kpis` ; la session est vérifiée avant la validation.
    const user = await AccountsServicesImpl.requireUser()
    const parsed = dashboardValidator.validateRevenueByZone(query)
    if (!parsed.success) throw new ValidationError(parsed.error)
    const period = periodFactory(parsed.data)
    const scope = scopeFactory(user)
    const { zoneIds } = parsed.data

    const [contracts, zones] = await Promise.all([
      DashboardReadRepositoriesImpl.findZoneContracts(scope, period, zoneIds),
      DashboardReadRepositoriesImpl.findZones(zoneIds),
    ])
    return revenueByZoneFactory({ contracts, zones, now })
  },
}
