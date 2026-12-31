// Seed de démonstration : des employés (avec leur compte), des décorateurs (avec leurs réalisations) et des biens
// fictifs, posés avec les photos générées de la maquette (`maquette/images/`).
//
//   pnpm db:seed-demo
//
// À lancer après `pnpm db:seed` (rôles, zones, catégories et types de biens) et avec au moins un compte Admin. Ce que
// `pnpm db:seed` ne crée pas (rôle « Stagiaire », types « Villas » et « Appartements », catégorie « Suite », taxes) est
// créé ici au besoin.
// **Base et stockage locaux par défaut** : refusé si `DATABASE_URL` ou `S3_ENDPOINT` n'est pas sur localhost.
// Une base distante (une base de démo, jamais la prod) se nomme explicitement : `pnpm db:seed-demo --cible <nom>` ;
// le script refuse alors toute base dont `current_database()` n'est pas ce nom. `DATABASE_URL` et les `S3_*` de la cible
// se passent en variables d'environnement (elles priment sur celles de `.env`).
//
// Le script passe par les **services** des features, au nom du premier Admin (`AccountsServicesImpl.runAsUser`) : mêmes
// validations, mêmes droits et même journal d'audit que l'application. Il est idempotent : un élément déjà présent
// (compte du même e-mail, décorateur du même nom, bien du même nom) est laissé tel quel, ses photos aussi.
// Les employés se connectent avec `prenom.nom@dynasty8.us` et le mot de passe `DEMO_PASSWORD`.
import { readFile } from "node:fs/promises"
import path from "node:path"

import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm"

import { ENV } from "@/core/env"
import { S3_STORAGE_PREFIXES } from "@/core/storage"
import { db } from "@/db"
import {
  clients,
  decorators,
  properties,
  roles,
  transactions,
  transactionTypes,
  taxes,
  user,
} from "@/db/schemas"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { ClientsServicesImpl } from "@/features/clients/services"
import { DecoratorsServicesImpl } from "@/features/decorators/services"
import { EmployeesServicesImpl } from "@/features/employees/services"
import { MediasServicesImpl } from "@/features/medias/services"
import { PropertiesServicesImpl } from "@/features/properties/services"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { RolesServicesImpl } from "@/features/roles/services"
import { StorageServicesImpl } from "@/features/storage/services"
import { TaxesServicesImpl } from "@/features/taxes/services"
import { TransactionsServicesImpl } from "@/features/transactions/services"
import { ZonesServicesImpl } from "@/features/zones/services"
import { toEmployeeEmail, toEmployeeLogin } from "@/lib/employee-login"
import { toFullName } from "@/lib/full-name"

import { assertLocalDatabase } from "../dev/mcp-dev"
import {
  DEMO_CLIENTS,
  DEMO_DECORATORS,
  DEMO_EMPLOYEES,
  DEMO_PASSWORD,
  DEMO_PROPERTIES,
  DEMO_SELLER,
  DEMO_TAXES,
  DEMO_TRAINEE_ROLE,
  DEMO_TRANSACTIONS,
  WORK_POOL,
  WORKS_PER_DECORATOR,
} from "./data"

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"])

function assertLocalStorage() {
  const host = new URL(ENV.S3_ENDPOINT).hostname
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(
      `Refusé : le stockage visé (${host}) n'est pas local. Le seed de démo ne tourne que sur localhost.`
    )
  }
}

// Un timestamp de départ, un par fichier : les clés `{préfixe}/{timestamp}.{ext}` restent uniques (`medias.key` l'est à vie).
let keyClock = Date.now()

// Envoie une image de la maquette sur S3 et crée sa ligne `medias` ; rend l'id du média.
async function uploadImage(file: string, prefix: string) {
  const body = await readFile(path.resolve(process.cwd(), file))
  const extension = path.extname(file).slice(1).toLowerCase()
  const key = `${prefix}/${keyClock++}.${extension}`
  const contentType = extension === "png" ? "image/png" : "image/jpeg"
  await StorageServicesImpl.put({ key, body, contentType })
  const media = await MediasServicesImpl.create({
    originalName: path.basename(file),
    size: body.byteLength,
    mimetype: contentType,
    extension,
    key,
  })
  return media.id
}

// Le premier compte Admin (rôle système) : celui au nom duquel le script écrit.
async function findAdminUserId() {
  const [admin] = await db
    .select({ id: user.id })
    .from(user)
    .innerJoin(roles, eq(roles.id, user.roleId))
    .where(and(eq(roles.kind, "system"), isNull(user.archivedAt)))
    .orderBy(asc(user.createdAt))
    .limit(1)
  if (!admin) {
    throw new Error(
      "Aucun compte Admin : lancer « pnpm db:seed » avec SEED_ADMIN_EMAIL, ou créer le premier Admin sur /creer-admin."
    )
  }
  return admin.id
}

async function seedEmployees() {
  const allRoles = await rolesByName()
  const zones = await ZonesServicesImpl.collections({ pageSize: 100 })
  const zoneIds = new Map(zones.items.map((zone) => [zone.name, zone.id]))

  let created = 0
  for (const demo of DEMO_EMPLOYEES) {
    const login = toEmployeeLogin(demo)
    const email = toEmployeeEmail(login)
    const [existing] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, email))
      .limit(1)
    if (existing) {
      console.log(`  = ${toFullName(demo)} : compte ${email} déjà présent`)
      continue
    }
    const roleId =
      demo.role === DEMO_TRAINEE_ROLE.name
        ? await findOrCreate(allRoles, demo.role, "rôle", createTraineeRole)
        : allRoles.get(demo.role)
    if (!roleId)
      throw new Error(`Rôle « ${demo.role} » introuvable (pnpm db:seed ?).`)
    const zoneId = zoneIds.get(demo.zone)

    const { employee } = await EmployeesServicesImpl.create({
      firstName: demo.firstName,
      lastName: demo.lastName,
      gender: demo.gender,
      phone: demo.phone,
      birthDate: demo.birthDate,
      roleId,
      login,
      password: DEMO_PASSWORD,
      zoneIds: zoneId ? [zoneId] : [],
    })
    const photoId = await uploadImage(
      demo.photo,
      S3_STORAGE_PREFIXES.employeesPictures
    )
    await EmployeesServicesImpl.updatePhoto(employee.id, { photoId })
    created += 1
    console.log(`  + ${toFullName(demo)} (${demo.role}) : ${email}`)
  }
  return created
}

// Le rôle « Stagiaire », juste sous le rôle le plus bas, avec ses permissions.
async function createTraineeRole() {
  const lowest = (await RolesServicesImpl.list()).at(-1)
  if (!lowest) throw new Error("Aucun rôle en base (pnpm db:seed ?).")
  const { id } = await RolesServicesImpl.create({
    name: DEMO_TRAINEE_ROLE.name,
    afterRoleId: lowest.id,
  })
  return RolesServicesImpl.update(id, {
    permissions: DEMO_TRAINEE_ROLE.permissions,
  })
}

async function rolesByName() {
  const rows = await db
    .select({ id: roles.id, name: roles.name })
    .from(roles)
    .where(isNull(roles.deletedAt))
  return new Map(rows.map((row) => [row.name, row.id]))
}

async function seedDecorators() {
  let created = 0
  for (const [index, demo] of DEMO_DECORATORS.entries()) {
    const [existing] = await db
      .select({ id: decorators.id })
      .from(decorators)
      .where(
        and(
          eq(decorators.firstName, demo.firstName),
          eq(decorators.lastName, demo.lastName),
          isNull(decorators.deletedAt)
        )
      )
      .limit(1)
    if (existing) {
      console.log(`  = ${toFullName(demo)} déjà présent`)
      continue
    }

    const decorator = await DecoratorsServicesImpl.create({
      firstName: demo.firstName,
      lastName: demo.lastName,
      phone: demo.phone,
      email: demo.email,
      experience: demo.experience,
      averageCreationTime: demo.averageCreationTime,
      decorationType: demo.decorationType,
    })
    const photoId = await uploadImage(
      demo.photo,
      S3_STORAGE_PREFIXES.decoratorPictures
    )
    await DecoratorsServicesImpl.updatePhoto(decorator.id, { photoId })

    // Trois réalisations par décorateur, en tournant dans le lot d'intérieurs : chacune est un fichier à elle.
    const workIds: string[] = []
    for (let offset = 0; offset < WORKS_PER_DECORATOR; offset++) {
      const file = WORK_POOL[(index + offset) % WORK_POOL.length]
      workIds.push(await uploadImage(file, S3_STORAGE_PREFIXES.decoratorWorks))
    }
    await DecoratorsServicesImpl.replaceWorks(decorator.id, {
      mediaIds: workIds,
    })
    created += 1
    console.log(
      `  + ${toFullName(demo)} : ${demo.decorationType}, ${workIds.length} réalisations`
    )
  }
  return created
}

// L'id de l'élément de ce nom, créé s'il manque. `ids` garde les éléments créés pour les suivants.
async function findOrCreate(
  ids: Map<string, string>,
  name: string,
  label: string,
  create: (name: string) => Promise<{ id: string }>
) {
  const existing = ids.get(name)
  if (existing) return existing
  const { id } = await create(name)
  ids.set(name, id)
  console.log(`  + ${label} « ${name} »`)
  return id
}

async function seedProperties() {
  const categories = await PropertyCategoriesServicesImpl.collections({
    pageSize: 100,
  })
  const categoryIds = new Map(
    categories.items.map((item) => [item.name, item.id])
  )
  const types = await PropertyTypesServicesImpl.collections({ pageSize: 100 })
  const typeIds = new Map(types.items.map((item) => [item.name, item.id]))

  let created = 0
  for (const demo of DEMO_PROPERTIES) {
    const [existing] = await db
      .select({ id: properties.id })
      .from(properties)
      .where(and(eq(properties.name, demo.name), isNull(properties.deletedAt)))
      .limit(1)
    if (existing) {
      console.log(`  = ${demo.name} déjà présent`)
      continue
    }
    const categoryId = await findOrCreate(
      categoryIds,
      demo.category,
      "catégorie",
      (name) => PropertyCategoriesServicesImpl.create({ name })
    )
    const typeId = demo.type
      ? await findOrCreate(typeIds, demo.type, "type de bien", (name) =>
          PropertyTypesServicesImpl.create({ name })
        )
      : null

    const photos: { id: string }[] = []
    for (const file of demo.photos) {
      photos.push({
        id: await uploadImage(file, S3_STORAGE_PREFIXES.propertyPictures),
      })
    }
    await PropertiesServicesImpl.create({
      name: demo.name,
      tagline: demo.tagline,
      typeId,
      categoryId,
      description: demo.description,
      address: demo.address,
      mapView: demo.map,
      commercialMode: demo.commercialMode,
      rentalPrice: demo.rentalPrice,
      salePrice: demo.salePrice,
      isFurnished: demo.isFurnished,
      chestType: demo.chestCapacity ? "chest" : "none",
      chestCapacity: demo.chestCapacity,
      isOnline: true,
      isAvailable: demo.isAvailable,
      photos,
    })
    created += 1
    console.log(
      `  + ${demo.name} : ${demo.category}, ${demo.photos.length} photo(s)`
    )
  }
  return created
}

// Les taxes des transactions qui restent à créer ; aucune si elles sont toutes déjà en base.
async function missingTransactionTaxes() {
  const present = await db
    .select({ invoiceNumber: transactions.invoiceNumber })
    .from(transactions)
    .where(
      and(
        inArray(
          transactions.invoiceNumber,
          DEMO_TRANSACTIONS.map((demo) => demo.invoiceNumber)
        ),
        isNull(transactions.deletedAt)
      )
    )
  const done = new Set(present.map((row) => row.invoiceNumber))
  const names = new Set(
    DEMO_TRANSACTIONS.filter((demo) => !done.has(demo.invoiceNumber)).flatMap(
      (demo) => demo.taxes
    )
  )
  return DEMO_TAXES.filter((tax) => names.has(tax.name))
}

// Les trois clients fictifs, puis les trois transactions. Le vendeur d'une transaction est l'employé connecté : elles
// se passent au nom du Patron de la démo (`DEMO_SELLER`), qui a `transaction:create`.
async function seedTransactions() {
  const clientIds = new Map<string, string>()
  for (const demo of DEMO_CLIENTS) {
    const name = toFullName(demo)
    const [existing] = await db
      .select({ id: clients.id })
      .from(clients)
      .where(
        and(
          eq(clients.firstName, demo.firstName),
          eq(clients.lastName, demo.lastName),
          isNull(clients.deletedAt)
        )
      )
      .limit(1)
    if (existing) {
      clientIds.set(name, existing.id)
      console.log(`  = client ${name} déjà présent`)
      continue
    }
    const client = await ClientsServicesImpl.create(demo)
    clientIds.set(name, client.id)
    console.log(`  + client ${name}`)
  }

  const [seller] = DEMO_EMPLOYEES.filter((e) => toFullName(e) === DEMO_SELLER)
  if (!seller)
    throw new Error(`Vendeur « ${DEMO_SELLER} » absent de DEMO_EMPLOYEES.`)
  const [sellerUser] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, toEmployeeEmail(toEmployeeLogin(seller))))
    .limit(1)
  if (!sellerUser)
    throw new Error(
      `Compte de ${DEMO_SELLER} introuvable : créer d'abord les employés.`
    )

  const typeRows = await db
    .select({ id: transactionTypes.id, name: transactionTypes.name })
    .from(transactionTypes)
    .where(isNull(transactionTypes.deletedAt))
  const typeIds = new Map(typeRows.map((row) => [row.name, row.id]))
  const taxRows = await db
    .select({ id: taxes.id, name: taxes.name })
    .from(taxes)
    .where(isNull(taxes.deletedAt))
  const taxIds = new Map(taxRows.map((row) => [row.name, row.id]))
  // Les taxes manquantes se créent ici, au nom de l'Admin : le vendeur, lui, n'a pas forcément `tax:create`.
  for (const tax of await missingTransactionTaxes()) {
    await findOrCreate(taxIds, tax.name, "taxe", () =>
      TaxesServicesImpl.create(tax)
    )
  }

  let created = 0
  await AccountsServicesImpl.runAsUser(sellerUser.id, async () => {
    for (const demo of DEMO_TRANSACTIONS) {
      const [existing] = await db
        .select({ id: transactions.id })
        .from(transactions)
        .where(
          and(
            eq(transactions.invoiceNumber, demo.invoiceNumber),
            isNull(transactions.deletedAt)
          )
        )
        .limit(1)
      if (existing) {
        console.log(`  = ${demo.invoiceNumber} déjà présent`)
        continue
      }
      const [property] = await db
        .select({ id: properties.id })
        .from(properties)
        .where(
          and(eq(properties.name, demo.property), isNull(properties.deletedAt))
        )
        .limit(1)
      const clientId = clientIds.get(demo.client)
      const typeId = typeIds.get(demo.type)
      if (!property)
        throw new Error(
          `Bien « ${demo.property} » introuvable : créer d'abord les biens.`
        )
      if (!clientId)
        throw new Error(`Client « ${demo.client} » absent de DEMO_CLIENTS.`)
      if (!typeId)
        throw new Error(
          `Type de transaction « ${demo.type} » introuvable (pnpm db:seed ?).`
        )
      const taxesToApply = demo.taxes.map((name) => {
        const id = taxIds.get(name)
        if (!id) throw new Error(`Taxe « ${name} » introuvable.`)
        return id
      })

      await TransactionsServicesImpl.create({
        clientId,
        propertyId: property.id,
        transactionTypeId: typeId,
        basePrice: demo.basePrice,
        taxIds: taxesToApply,
        status: demo.status,
        keyCount: demo.keyCount,
        keyNumber: demo.keyNumber,
        invoiceNumber: demo.invoiceNumber,
      })
      created += 1
      console.log(
        `  + ${demo.invoiceNumber} : ${demo.client} — ${demo.property} (${demo.type})`
      )
    }
  })
  return created
}

// `--cible <nom>` : la base distante visée, nommée explicitement (sinon, local seulement).
function targetDatabase() {
  const index = process.argv.indexOf("--cible")
  return index === -1 ? null : (process.argv[index + 1] ?? null)
}

async function assertTargetDatabase(expected: string) {
  const result = await db.execute<{ name: string }>(
    sql`select current_database() as name`
  )
  const name = result.rows[0]?.name
  if (name !== expected) {
    throw new Error(
      `Refusé : la base visée est « ${name} », pas « ${expected} ».`
    )
  }
  console.log(
    `Cible distante : ${name} (stockage ${new URL(ENV.S3_ENDPOINT).hostname}).`
  )
}

async function main() {
  const target = targetDatabase()
  if (target) {
    await assertTargetDatabase(target)
  } else {
    assertLocalDatabase()
    assertLocalStorage()
  }

  const adminId = await findAdminUserId()
  await AccountsServicesImpl.runAsUser(adminId, async () => {
    console.log("Employés")
    const employees = await seedEmployees()
    console.log("Décorateurs")
    const decoratorCount = await seedDecorators()
    console.log("Biens")
    const propertyCount = await seedProperties()
    console.log("Clients et transactions")
    const transactionCount = await seedTransactions()
    console.log(
      `\nTerminé : ${employees} employé(s), ${decoratorCount} décorateur(s), ${propertyCount} bien(s), ${transactionCount} transaction(s) créés.`
    )
    if (employees > 0) {
      console.log(
        `Connexion des employés : prenom.nom@dynasty8.us / ${DEMO_PASSWORD}`
      )
    }
  })
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => db.$client.end())
