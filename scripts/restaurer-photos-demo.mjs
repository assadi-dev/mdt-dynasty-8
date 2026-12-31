// Renvoie sur S3 les images du site de démo dont le lien est mort, à partir des fichiers du dépôt que
// `pnpm db:seed-demo` envoie (`maquette/images`, dont les vues de biens de `maquette/images/biens`) et des photos
// de biens fictifs (`public/mocks`). La base n'est que lue : chaque fichier repart sous la clé qu'elle connaît déjà
// (`medias.key`).
//
//   node scripts/restaurer-photos-demo.mjs --base demo-dynasty-8-db --bucket demo-dynasty-8-bucket
//   node scripts/restaurer-photos-demo.mjs --base demo-dynasty-8-db --bucket demo-dynasty-8-bucket --appliquer
//
// Sans `--appliquer`, rien n'est écrit. Lit dans `.env` : DATABASE_URL_PROD (qui doit viser la base de démo)
// et DEMO_S3_*. Une image de la base et un fichier du dépôt se correspondent quand ils ont le même nom
// d'origine et la même taille. Les photos d'employés venues de la V1 : `restaurer-photos-employes.mjs`.

import { readdirSync, readFileSync, statSync } from "node:fs"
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
const SOURCE_DIRS = ["maquette/images", "public/mocks"]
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
// Des images fictives : elles ne vont que sur une base et un bucket de démo.
if (!args.base.includes("demo") || !args.bucket.includes("demo")) {
  fail("Ce script n'écrit que pour la démo : base et bucket « demo ».")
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
  // Le serveur répond parfois 403 à une requête qu'il accepte à l'essai suivant.
  maxAttempts: 5,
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

async function retry(action, attempts = 4) {
  try {
    return await action()
  } catch (error) {
    if (error.name === "NoSuchBucket" || attempts <= 1) throw error
    await new Promise((resolve) => setTimeout(resolve, 1000))
    return retry(action, attempts - 1)
  }
}

/** Les fichiers du dépôt, rangés par « nom|taille ». */
function readSources() {
  const files = new Map()
  for (const dir of SOURCE_DIRS) {
    for (const entry of readdirSync(path.join(ROOT, dir), {
      recursive: true,
      withFileTypes: true,
    })) {
      if (!entry.isFile()) continue
      const file = path.join(entry.parentPath, entry.name)
      const id = `${entry.name}|${statSync(file).size}`
      files.set(id, [...(files.get(id) ?? []), file])
    }
  }
  return files
}

/** Les images qu'un écran affiche : biens, employés, décorateurs et réalisations. Lecture seule. */
async function readDatabaseImages() {
  const client = new pg.Client({ connectionString: databaseUrl })
  await client.connect()
  try {
    await client.query("begin read only")
    const { rows } = await client.query(`
      with linked (media_id, kind, owner) as (
        select pp.media_id, 'biens', p.name
        from properties p
        join property_photos pp on pp.property_id = p.id and pp.deleted_at is null
        where p.deleted_at is null
        union
        select e.photo_id, 'employés', concat_ws(' ', e.first_name, e.last_name)
        from employees e
        union
        select d.photo_id, 'décorateurs', concat_ws(' ', d.first_name, d.last_name)
        from decorators d where d.deleted_at is null
        union
        select w.media_id, 'réalisations', concat_ws(' ', d.first_name, d.last_name)
        from decorators d
        join decorator_works w on w.decorator_id = d.id
        where d.deleted_at is null
      )
      select l.kind, l.owner, m.key, m.mimetype,
             m.original_name as "originalName", m.size::int as size
      from linked l
      join medias m on m.id = l.media_id and m.deleted_at is null
      order by 1, 2, m.key`)
    return rows
  } finally {
    await client.query("rollback").catch(() => {})
    await client.end()
  }
}

/** La taille de chaque objet du bucket. Lève si le bucket n'existe pas. */
async function readBucket() {
  const sizes = new Map()
  let token
  do {
    const page = await retry(() =>
      s3.send(
        new ListObjectsV2Command({
          Bucket: args.bucket,
          ContinuationToken: token,
        })
      )
    )
    for (const object of page.Contents ?? []) sizes.set(object.Key, object.Size)
    token = page.NextContinuationToken
  } while (token)
  return sizes
}

/** Le fichier du dépôt qui est cette image ; aucun si plusieurs fichiers différents correspondent. */
function findSource(image, sources) {
  const files = sources.get(`${image.originalName}|${image.size}`) ?? []
  if (files.length === 0) return null
  const body = readFileSync(files[0])
  return files.every((file) => readFileSync(file).equals(body)) ? body : null
}

const sources = readSources()
const [images, objects] = await Promise.all([
  readDatabaseImages(),
  readBucket(),
])

const toSend = []
const skipped = []
let inPlace = 0
for (const image of images) {
  if (objects.get(image.key) === image.size) {
    inPlace++
    continue
  }
  const body = findSource(image, sources)
  if (body) toSend.push({ image, body })
  else skipped.push(image)
}

console.log(`Base ${args.base} · bucket ${args.bucket}`)
console.log(`Images affichées par le site : ${images.length}`)
console.log(`  en place : ${inPlace}`)
console.log(`À envoyer depuis le dépôt : ${toSend.length}`)
for (const [kind, items] of Map.groupBy(toSend, ({ image }) => image.kind)) {
  console.log(`  ${kind} : ${items.length}`)
}
console.log(`Sans remplacement dans le dépôt : ${skipped.length}`)
for (const image of skipped) {
  console.log(`  ${image.kind} · ${image.owner} · ${image.originalName}`)
}

if (!args.appliquer) {
  console.log(
    "\nSimulation : rien n'a été écrit. Ajouter --appliquer pour envoyer."
  )
  process.exit(0)
}

const errors = []
const queue = [...toSend]
await Promise.all(
  Array.from({ length: PARALLEL_UPLOADS }, async () => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      const { image, body } = item
      try {
        await retry(() =>
          s3.send(
            new PutObjectCommand({
              Bucket: args.bucket,
              Key: image.key,
              Body: body,
              ContentType: image.mimetype,
            })
          )
        )
      } catch (error) {
        errors.push(`${image.owner} (${image.key}) : ${error}`)
      }
    }
  })
)

const after = await readBucket()
const sent = toSend.filter(
  ({ image }) => after.get(image.key) === image.size
).length

console.log(`\nEnvoyées et vérifiées : ${sent}/${toSend.length}`)
if (errors.length > 0) {
  console.log(`Erreurs (${errors.length}) :\n  ${errors.join("\n  ")}`)
}
if (sent !== toSend.length) process.exitCode = 1
