// Renvoie sur S3 les photos de biens dont le lien est mort, à partir de l'export de la V1
// (`dynasty-backup/tools/biens`) et, à défaut, des images reprises d'un cache de navigateur
// (`backup/cache-navigateur`, reconnues par le nom de leur clé et leur taille). La base n'est que lue :
// chaque fichier repart sous la clé qu'elle connaît déjà (`medias.key`), les liens du site remarchent
// donc sans toucher aux biens.
//
//   node scripts/restaurer-photos-biens.mjs --base dynasty-8-db --bucket mdt-dynasty-8-bucket
//   node scripts/restaurer-photos-biens.mjs --base dynasty-8-db --bucket mdt-dynasty-8-bucket --appliquer
//
// Sans `--appliquer`, rien n'est écrit. Lit dans `.env` : DATABASE_URL_PROD et DEMO_S3_* (les clés du
// serveur S3 de production, qui voient aussi le bucket du site).
//
// Une photo de la base et un fichier de l'export se correspondent quand le bien porte le même nom et que
// le fichier a le même nom d'origine et la même taille. Un fichier déjà en place à la bonne taille n'est
// pas réécrit.

import { createHash } from "node:crypto"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"

import {
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import pg from "pg"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const BACKUP_DIR = path.join(ROOT, "dynasty-backup/tools/biens")
const CACHE_DIR = path.join(ROOT, "backup/cache-navigateur")
const PARALLEL_UPLOADS = 4

const { values: args } = parseArgs({
  options: {
    base: { type: "string" },
    bucket: { type: "string" },
    appliquer: { type: "boolean", default: false },
  },
})

if (!args.base || !args.bucket) {
  fail("Il faut nommer la base et le bucket : --base <nom> --bucket <nom>")
}

process.loadEnvFile(path.join(ROOT, ".env"))

const databaseUrl = requireEnv("DATABASE_URL_PROD")
const database = new URL(databaseUrl).pathname.slice(1)
if (database !== args.base) {
  fail(`DATABASE_URL_PROD vise « ${database} », pas « ${args.base} ».`)
}

const s3 = new S3Client({
  endpoint: requireEnv("DEMO_S3_ENDPOINT"),
  region: requireEnv("DEMO_S3_REGION"),
  credentials: {
    accessKeyId: requireEnv("DEMO_S3_ACCESS_KEY"),
    secretAccessKey: requireEnv("DEMO_S3_SECRET_KEY"),
  },
  forcePathStyle: true,
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
})

function fail(message) {
  console.error(message)
  process.exit(1)
}

function requireEnv(name) {
  return process.env[name] || fail(`Variable absente du .env : ${name}`)
}

function normalize(name) {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
}

/** Les photos de l'export, rangées par nom de bien (deux dossiers peuvent porter le même). */
function readBackup() {
  const byName = new Map()
  for (const entry of readdirSync(BACKUP_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const folder = path.join(BACKUP_DIR, entry.name)
    const data = JSON.parse(
      readFileSync(path.join(folder, "property.json"), "utf8")
    )
    const name = normalize(data.property.name)
    const photos = data.photos.map((photo) => ({
      ...photo,
      path: path.join(folder, photo.file),
    }))
    byName.set(name, [...(byName.get(name) ?? []), ...photos])
  }
  return byName
}

/** Les images reprises d'un cache de navigateur, par nom de clé : « 01-1797.jpg » est la clé « …/1797.jpg ». */
function readBrowserCache() {
  const byKeyName = new Map()
  if (!existsSync(CACHE_DIR)) return byKeyName
  for (const entry of readdirSync(CACHE_DIR, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile()) continue
    const file = path.join(entry.parentPath, entry.name)
    const body = readFileSync(file)
    byKeyName.set(entry.name.replace(/^\d{2}-/, ""), {
      path: file,
      size: body.length,
      sha256: sha256(body),
    })
  }
  return byKeyName
}

/** Les photos actives des biens non supprimés. Transaction en lecture seule. */
async function readDatabasePhotos() {
  const client = new pg.Client({ connectionString: databaseUrl })
  await client.connect()
  try {
    await client.query("begin read only")
    const { rows } = await client.query(`
      select p.name as property, pp.position, m.key, m.mimetype,
             m.original_name as "originalName", m.size::int as size
      from properties p
      join property_photos pp on pp.property_id = p.id and pp.deleted_at is null
      join medias m on m.id = pp.media_id and m.deleted_at is null
      where p.deleted_at is null
      order by p.name, pp.position, pp.id`)
    return rows
  } finally {
    await client.query("rollback").catch(() => {})
    await client.end()
  }
}

/** La taille de chaque objet des photos de biens. Lève si le bucket n'existe pas. */
async function readBucket() {
  const sizes = new Map()
  let token
  do {
    const page = await s3.send(
      new ListObjectsV2Command({
        Bucket: args.bucket,
        Prefix: "photos/properties/",
        ContinuationToken: token,
      })
    )
    for (const object of page.Contents ?? []) sizes.set(object.Key, object.Size)
    token = page.NextContinuationToken
  } while (token)
  return sizes
}

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex")
}

/** Le fichier de l'export qui est cette photo, ou la raison pour laquelle on n'en choisit aucun. */
function findBackupFile(photo, backup) {
  const candidates = backup.get(normalize(photo.property))
  if (!candidates) return { reason: "bien absent de la sauvegarde" }

  const matches = candidates.filter(
    (file) =>
      file.originalName === photo.originalName && file.size === photo.size
  )
  if (matches.length === 0) return { reason: "fichier absent de la sauvegarde" }
  if (new Set(matches.map((file) => file.sha256)).size > 1) {
    return { reason: "plusieurs fichiers différents correspondent" }
  }
  return { file: matches[0] }
}

async function upload({ photo, file }) {
  const body = readFileSync(file.path)
  if (sha256(body) !== file.sha256) {
    throw new Error(`fichier source altéré : ${file.path}`)
  }
  await s3.send(
    new PutObjectCommand({
      Bucket: args.bucket,
      Key: photo.key,
      Body: body,
      ContentType: photo.mimetype,
    })
  )
}

const backup = readBackup()
const browserCache = readBrowserCache()
const [photos, objects] = await Promise.all([
  readDatabasePhotos(),
  readBucket(),
])

const toSend = []
const skipped = []
let dead = 0
let different = 0
for (const photo of photos) {
  const size = objects.get(photo.key)
  if (size === photo.size) continue
  if (size === undefined) dead++
  else different++
  const { file, reason } = findBackupFile(photo, backup)
  const cached = browserCache.get(path.basename(photo.key))
  if (file) toSend.push({ photo, file })
  else if (cached?.size === photo.size) {
    toSend.push({ photo, file: cached, fromCache: true })
  } else skipped.push({ photo, reason })
}

console.log(`Base ${args.base} · bucket ${args.bucket}`)
console.log(`Photos de biens dans la base : ${photos.length}`)
console.log(`  en place : ${photos.length - dead - different}`)
console.log(`  liens morts : ${dead}`)
console.log(`  fichier différent : ${different}`)
const fromCache = toSend.filter((item) => item.fromCache).length
console.log(`À envoyer : ${toSend.length}`)
console.log(`  depuis la sauvegarde : ${toSend.length - fromCache}`)
console.log(`  depuis le cache du navigateur : ${fromCache}`)

if (skipped.length > 0) {
  console.log(`\nSans remplacement (${skipped.length}), à remettre à la main :`)
  const groups = Map.groupBy(
    skipped,
    ({ photo, reason }) => `${photo.property} · ${reason}`
  )
  for (const [label, items] of groups)
    console.log(`  ${label} : ${items.length}`)
}

if (!args.appliquer) {
  console.log(
    "\nSimulation : rien n'a été écrit. Ajouter --appliquer pour envoyer."
  )
  process.exit(0)
}

const errors = []
let sent = 0
const queue = [...toSend]
await Promise.all(
  Array.from({ length: PARALLEL_UPLOADS }, async () => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      try {
        await upload(item)
        sent++
        if (sent % 50 === 0) console.log(`  ${sent}/${toSend.length}`)
      } catch (error) {
        errors.push(`${item.photo.property} (${item.photo.key}) : ${error}`)
      }
    }
  })
)

const after = await readBucket()
const stillBroken = photos.filter(
  (photo) => after.get(photo.key) !== photo.size
)

console.log(`\nEnvoyées : ${sent}/${toSend.length}`)
console.log(`Liens encore morts après vérification : ${stillBroken.length}`)
if (errors.length > 0) {
  console.log(`Erreurs (${errors.length}) :\n  ${errors.join("\n  ")}`)
  process.exitCode = 1
}
