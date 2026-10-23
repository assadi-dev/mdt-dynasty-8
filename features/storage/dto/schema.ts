import { z } from "zod"

// Limites du stockage S3 (S3 et MinIO).
// Une clé d'objet tient dans 1024 octets (UTF-8).
export const STORAGE_KEY_MAX_BYTES = 1024
// Un fichier envoyé par le serveur (`put`) passe par la mémoire : au-delà de 25 Mo, on le fait envoyer
// directement par le navigateur, par URL pré-signée.
export const STORAGE_PUT_MAX_SIZE = 25 * 1024 * 1024
// Une URL pré-signée vit 15 minutes par défaut, et au plus 7 jours (la limite de la signature V4).
export const STORAGE_PRESIGN_DEFAULT_EXPIRES = 15 * 60
export const STORAGE_PRESIGN_MAX_EXPIRES = 7 * 24 * 60 * 60
// Une suppression groupée (`DeleteObjects`) prend 1000 clés au plus ; une page de liste en rend autant.
export const STORAGE_DELETE_BATCH_SIZE = 1000
// S3 n'écrit qu'un objet par requête (pas de `put` groupé) : `putMany` en envoie plusieurs à la fois, mais
// pas tous d'un coup (le réseau et la mémoire du serveur ne suivraient pas). Autant qu'Uppy en envoie en
// parallèle par défaut.
export const STORAGE_PUT_MANY_CONCURRENCY = 5
// `existsMany` fait une requête par clé (`HeadObject`), pas plus de ce nombre à la fois.
export const STORAGE_EXISTS_MANY_CONCURRENCY = 5
export const STORAGE_DEFAULT_CONTENT_TYPE = "application/octet-stream"

const encoder = new TextEncoder()

// La clé d'un objet (`medias.key`), telle qu'elle est stockée : on la refuse plutôt que de la
// corriger en silence (la clé rendue doit être celle qu'on a demandée). Une clé générée n'a rien de
// tout cela : pas de `/` au bord (un objet n'est pas un dossier), pas de segment `..` ni `.`, pas de
// `\` ni de caractère de contrôle, pas d'espace au bord.
export const storageKeySchema = z
  .string()
  .min(1, "La clé du fichier est obligatoire.")
  .refine(
    (key) => encoder.encode(key).length <= STORAGE_KEY_MAX_BYTES,
    `La clé du fichier tient en ${STORAGE_KEY_MAX_BYTES} octets au plus.`
  )
  .refine(
    (key) => key === key.trim(),
    "La clé du fichier ne commence ni ne finit par une espace."
  )
  .refine(
    (key) => !key.startsWith("/") && !key.endsWith("/"),
    "La clé du fichier ne commence ni ne finit par « / »."
  )
  .refine(
    (key) =>
      key
        .split("/")
        .every((part) => part !== "" && part !== "." && part !== ".."),
    "La clé du fichier ne contient ni segment vide, ni « . », ni « .. »."
  )
  .refine(
    (key) => !/[\\\u0000-\u001f\u007f]/.test(key),
    "La clé du fichier ne contient ni « \\ » ni caractère de contrôle."
  )

// « image/jpeg », avec des paramètres s'il y en a (« text/plain; charset=utf-8 »).
const contentTypeSchema = z
  .string()
  .regex(
    /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+(\s*;\s*[a-z0-9-]+=[^;\s]+)*$/i,
    "Type de contenu invalide (attendu : « type/sous-type »)."
  )

// Le nom d'un bucket S3 : 3 à 63 caractères, minuscules, chiffres, points et tirets, commence et finit
// par une lettre ou un chiffre.
export const bucketNameSchema = z
  .string()
  .regex(
    /^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/,
    "Nom de bucket invalide (3 à 63 caractères : minuscules, chiffres, points et tirets)."
  )

// ------------------------------------------------------------------------------------------------
// Entrées
// ------------------------------------------------------------------------------------------------

// Écrire un objet depuis le serveur. `body` : le texte ou les octets du fichier (un `Buffer` est un
// `Uint8Array`). Sans type de contenu : un flux d'octets quelconque.
export const putObjectSchema = z.object({
  key: storageKeySchema,
  body: z
    .union([z.string(), z.instanceof(Uint8Array)])
    .refine(
      (body) =>
        (typeof body === "string"
          ? encoder.encode(body).length
          : body.byteLength) <= STORAGE_PUT_MAX_SIZE,
      "Fichier trop volumineux (25 Mo au plus) : envoyez-le par une URL pré-signée."
    ),
  contentType: contentTypeSchema.default(STORAGE_DEFAULT_CONTENT_TYPE),
})

export type PutObjectDto = z.input<typeof putObjectSchema>

// Écrire plusieurs objets : au moins un, chacun valide comme pour `put`, et **chaque clé une seule fois**
// (deux corps pour la même clé : lequel garder ? la demande est refusée plutôt que devinée). Un objet
// invalide refuse toute la demande, rien n'est écrit. Pas de plafond sur le nombre : `putMany` les envoie
// `STORAGE_PUT_MANY_CONCURRENCY` à la fois.
export const putManySchema = z
  .array(putObjectSchema)
  .min(1, "Indiquez au moins un fichier à envoyer.")
  .refine(
    (objects) =>
      new Set(objects.map((object) => object.key)).size === objects.length,
    "Deux fichiers portent la même clé."
  )

export type PutManyDto = z.input<typeof putManySchema>

// Une liste de clés pour une action multiple : au moins une, chacune valide ; une clé répétée ne compte
// qu'une fois (la première place gagne). Une clé invalide refuse toute la demande : rien n'est fait. Pas de
// plafond : chaque action borne elle-même son travail (lots de `STORAGE_DELETE_BATCH_SIZE`, requêtes
// `STORAGE_EXISTS_MANY_CONCURRENCY` à la fois).
function keyListSchema(emptyMessage: string) {
  return z
    .array(storageKeySchema)
    .min(1, emptyMessage)
    .transform((keys) => [...new Set(keys)])
}

// Retirer plusieurs fichiers.
export const removeManyKeysSchema = keyListSchema(
  "Indiquez au moins un fichier à retirer."
)

export type RemoveManyKeysDto = z.input<typeof removeManyKeysSchema>

// Vérifier plusieurs fichiers.
export const existsManyKeysSchema = keyListSchema(
  "Indiquez au moins un fichier à vérifier."
)

export type ExistsManyKeysDto = z.input<typeof existsManyKeysSchema>

export const STORAGE_PRESIGN_OPERATIONS = ["upload", "download"] as const

// Signer l'adresse d'un objet : `upload` pour qu'un client l'envoie directement (PUT), `download` pour
// qu'il le lise (GET) sans que le bucket soit public. Le type de contenu ne se signe que pour un envoi :
// le client devra alors envoyer exactement ce `Content-Type`.
export const presignSchema = z
  .object({
    key: storageKeySchema,
    operation: z.enum(STORAGE_PRESIGN_OPERATIONS),
    expiresIn: z
      .number()
      .int("La durée se compte en secondes entières.")
      .min(1, "La durée de l'URL est d'une seconde au moins.")
      .max(
        STORAGE_PRESIGN_MAX_EXPIRES,
        "La durée de l'URL ne dépasse pas 7 jours."
      )
      .default(STORAGE_PRESIGN_DEFAULT_EXPIRES),
    contentType: contentTypeSchema.optional(),
  })
  .refine(
    (dto) => dto.operation === "upload" || dto.contentType === undefined,
    {
      path: ["contentType"],
      message: "Le type de contenu ne se signe que pour un envoi.",
    }
  )

export type PresignDto = z.input<typeof presignSchema>

// Une plage d'octets, comme l'en-tête `Range` d'une lecture par morceaux : « bytes=0-1023 » (du premier au
// dernier octet demandé, inclus), « bytes=1024- » (jusqu'à la fin du fichier) ou « bytes=-500 » (les 500
// derniers octets). Une seule plage : S3 n'en sert pas plusieurs d'un coup. Une fin avant son début n'a pas de
// sens (« bytes=10-5 »).
export const storageRangeSchema = z
  .string()
  .regex(
    /^bytes=(\d+-\d*|-\d+)$/,
    "Plage d'octets invalide (attendu : « bytes=0-1023 », « bytes=1024- » ou « bytes=-500 »)."
  )
  .refine((range) => {
    const [, start, end] = /^bytes=(\d*)-(\d*)$/.exec(range) ?? []
    return start === "" || end === "" || Number(end) >= Number(start)
  }, "La fin de la plage d'octets précède son début.")

// Lire un objet, en entier ou par morceaux (`range`). C'est ce qui permet de lire une vidéo sans la
// charger : le navigateur demande la partie dont il a besoin.
export const readObjectSchema = z.object({
  key: storageKeySchema,
  range: storageRangeSchema.optional(),
})

export type ReadObjectDto = z.input<typeof readObjectSchema>

// Un objet lu : son contenu **en flux** (jamais chargé en mémoire en entier : une vidéo de plusieurs Go passe
// par là), et de quoi répondre à un client HTTP. `size` compte les octets de **ce flux** (la plage demandée,
// ou tout le fichier) ; `contentRange` dit quelle plage est servie (« bytes 0-1023/5242880 ») et reste `null`
// pour le fichier entier ; `etag` est l'empreinte de S3 sans ses guillemets, `null` s'il n'en donne pas.
export type StoredFile = {
  body: ReadableStream<Uint8Array>
  size: number
  contentRange: string | null
  etag: string | null
}

// Vider un bucket, ou le supprimer : le nom est exigé, jamais deviné, pour qu'on ne touche pas au bucket
// sans l'avoir nommé. Le service ne touche qu'à celui de l'application.
export const clearBucketSchema = z.object({ bucket: bucketNameSchema })
export const deleteBucketSchema = z.object({ bucket: bucketNameSchema })

export type ClearBucketDto = z.input<typeof clearBucketSchema>
export type DeleteBucketDto = z.input<typeof deleteBucketSchema>

// ------------------------------------------------------------------------------------------------
// Entités rendues
// ------------------------------------------------------------------------------------------------

// Un objet écrit : de quoi remplir une ligne `medias` (`key`, `size`, `mimetype`).
export const StoredObjectSchema = z.object({
  bucket: z.string(),
  key: z.string(),
  // Octets.
  size: z.number().int().min(0),
  contentType: z.string(),
  // L'empreinte que S3 renvoie, sans ses guillemets ; `null` s'il n'en donne pas.
  etag: z.string().nullable(),
})

export type StoredObject = z.infer<typeof StoredObjectSchema>

// Le résultat de `putMany`, fichier par fichier, dans la forme des autres actions multiples du projet :
// `fail` dit pour chaque refus son `id` (la clé) et sa `reason` (un message sans détail du SDK). À la
// différence de `removeMany`, `success` rend les objets écrits (pas seulement leurs clés) : taille, type et
// empreinte servent à remplir les lignes `medias`. Les deux listes gardent l'ordre de la demande.
export const PutManyResultSchema = z.object({
  success: z.array(StoredObjectSchema),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type PutManyResult = z.infer<typeof PutManyResultSchema>

// Une adresse signée : l'URL, la méthode à employer et les en-têtes que le client doit envoyer
// avec (`Content-Type` d'un envoi signé). `expiresAt` : quand elle cesse de valoir.
export const PresignedUrlSchema = z.object({
  key: z.string(),
  method: z.enum(["GET", "PUT"]),
  url: z.url(),
  headers: z.record(z.string(), z.string()),
  expiresAt: z.coerce.date(),
})

export type PresignedUrl = z.infer<typeof PresignedUrlSchema>

// Le résultat de `removeMany`, fichier par fichier, dans la forme des autres actions multiples du projet :
// `success` les clés retirées, `fail` les autres, chacune avec son `id` (la clé) et sa `reason` (un message
// sans détail du SDK). Les deux listes gardent l'ordre de la demande.
export const RemoveManyResultSchema = z.object({
  success: z.array(z.string()),
  fail: z.array(z.object({ id: z.string(), reason: z.string() })),
})

export type RemoveManyResult = z.infer<typeof RemoveManyResultSchema>

export const ClearBucketResultSchema = z.object({
  bucket: z.string(),
  deleted: z.number().int().min(0),
})

export type ClearBucketResult = z.infer<typeof ClearBucketResultSchema>

// Le résultat de `existsMany`, clé par clé : `found` celles dont l'objet existe, `missing` les autres. Les
// deux listes gardent l'ordre de la demande. Pas de `fail` : une clé qu'on n'a pas pu vérifier n'est ni
// trouvée ni manquante, `existsMany` lève alors (BadGateway / ServiceUnavailable).
export const ExistsManyResultSchema = z.object({
  found: z.array(z.string()),
  missing: z.array(z.string()),
})

export type ExistsManyResult = z.infer<typeof ExistsManyResultSchema>
