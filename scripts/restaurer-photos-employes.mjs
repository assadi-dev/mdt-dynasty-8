// Renvoie sur S3 les photos d'employés dont le lien est mort, à partir de la sauvegarde de la V1
// (dump MySQL et dossier `storage`). La base n'est que lue : chaque fichier repart sous la clé qu'elle
// connaît déjà (`medias.key`).
//
//   node scripts/restaurer-photos-employes.mjs --base dynasty-8-db --bucket mdt-dynasty-8-bucket
//   node scripts/restaurer-photos-employes.mjs --base dynasty-8-db --bucket mdt-dynasty-8-bucket --appliquer
//
// Sans `--appliquer`, rien n'est écrit. Lit dans `.env` : DATABASE_URL_PROD et DEMO_S3_*.
// La photo d'une fiche est reconnue dans le dump par son nom d'origine et sa taille.

import { existsSync, readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"
import { gunzipSync } from "node:zlib"

import {
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import pg from "pg"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const BACKUP_DIR = path.join(ROOT, "dynasty-backup/backup-dynasty-8")
const FILES_DIR = path.join(BACKUP_DIR, "storage/images/employees")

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

/** Les fichiers d'employés de la V1, chacun avec le nom d'origine et la taille que le dump lui donne. */
function readBackup() {
  const dumps = readdirSync(BACKUP_DIR).filter((f) => f.endsWith(".sql.gz"))
  if (dumps.length !== 1) fail(`Un seul dump attendu dans ${BACKUP_DIR}`)
  const sql = gunzipSync(readFileSync(path.join(BACKUP_DIR, dumps[0])))
  // (id,'nom d'origine',taille,'type','/chemin/fichier',…) : la table `photos` du dump MySQL.
  const rows = sql
    .toString("utf8")
    .matchAll(/\(\d+,'((?:[^'\\]|\\.)*)',(\d+),'[^']*','([^']*)'/g)

  const files = []
  for (const [, originalName, size, url] of rows) {
    const file = path.join(FILES_DIR, path.basename(url))
    if (!existsSync(file)) continue
    files.push({
      originalName: originalName.replace(/\\(.)/g, "$1"),
      size: Number(size),
      path: file,
    })
  }
  return files
}

/** Les photos liées à une fiche, supprimée ou non. Transaction en lecture seule. */
async function readDatabasePhotos() {
  const client = new pg.Client({ connectionString: databaseUrl })
  await client.connect()
  try {
    await client.query("begin read only")
    const { rows } = await client.query(`
      select concat_ws(' ', e.first_name, e.last_name) as employee, m.key, m.mimetype,
             m.original_name as "originalName", m.size::int as size
      from employees e
      join medias m on m.id = e.photo_id and m.deleted_at is null
      order by 1`)
    return rows
  } finally {
    await client.query("rollback").catch(() => {})
    await client.end()
  }
}

/**
 * La taille de l'objet, ou `null` s'il n'existe pas. Le serveur répond parfois 403 à une requête qu'il
 * accepte à l'essai suivant : on réessaie avant de lever.
 */
async function objectSize(key, attempts = 4) {
  try {
    const head = await s3.send(
      new HeadObjectCommand({ Bucket: args.bucket, Key: key })
    )
    return head.ContentLength
  } catch (error) {
    if (error.name === "NotFound") return null
    if (attempts <= 1) throw error
    await new Promise((resolve) => setTimeout(resolve, 1000))
    return objectSize(key, attempts - 1)
  }
}

const backup = readBackup()
const photos = await readDatabasePhotos()

const toSend = []
const skipped = []
let inPlace = 0
for (const photo of photos) {
  if ((await objectSize(photo.key)) === photo.size) {
    inPlace++
    continue
  }
  const matches = backup.filter(
    (file) =>
      file.originalName === photo.originalName && file.size === photo.size
  )
  const body = matches.length > 0 ? readFileSync(matches[0].path) : null
  if (
    body?.length === photo.size &&
    matches.every((file) => readFileSync(file.path).equals(body))
  ) {
    toSend.push({ photo, body })
  } else skipped.push(photo)
}

console.log(`Base ${args.base} · bucket ${args.bucket}`)
console.log(`Photos liées à une fiche : ${photos.length}`)
console.log(`  en place : ${inPlace}`)
console.log(`À envoyer depuis la sauvegarde : ${toSend.length}`)
for (const { photo } of toSend) console.log(`  ${photo.employee}`)
console.log(`Sans remplacement : ${skipped.length}`)
for (const photo of skipped) console.log(`  ${photo.employee}`)

if (!args.appliquer) {
  console.log(
    "\nSimulation : rien n'a été écrit. Ajouter --appliquer pour envoyer."
  )
  process.exit(0)
}

let sent = 0
for (const { photo, body } of toSend) {
  await s3.send(
    new PutObjectCommand({
      Bucket: args.bucket,
      Key: photo.key,
      Body: body,
      ContentType: photo.mimetype,
    })
  )
  if ((await objectSize(photo.key)) === photo.size) sent++
}
console.log(`\nEnvoyées et vérifiées : ${sent}/${toSend.length}`)
if (sent !== toSend.length) process.exitCode = 1
