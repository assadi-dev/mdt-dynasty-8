import z from "zod"

// Variables d'environnement validées au démarrage : une variable manquante ou invalide
// fait échouer le lancement plutôt qu'une requête plus tard.
// Serveur uniquement (contient des secrets) : ne jamais importer depuis un composant client.
// Les variables DOCKER_* (compose.yml) et SEED_* (`pnpm db:seed`) ne sont pas lues par l'app.
const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  APP_NAME: z.string().min(1).default("Dynasty 8"),

  // Base de données
  DATABASE_URL: z.url(),

  // Better Auth (lues aussi directement par Better Auth)
  BETTER_AUTH_SECRET: z
    .string()
    .min(
      32,
      "BETTER_AUTH_SECRET : 32 caractères minimum (openssl rand -base64 32)"
    ),
  BETTER_AUTH_URL: z.url(),

  // Stockage S3 (MinIO en local)
  S3_ENDPOINT: z.url(),
  S3_REGION: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),

  // Dossier où les fichiers reçus attendent avant d'aller sur S3 (`features/uploads`) : relatif à la
  // racine du projet (le dépôt de l'app, `process.cwd()`).
  UPLOAD_CHUNK_DIR: z.string().min(1).default("chunk"),

  // Public (exposée au navigateur par Next)
  NEXT_PUBLIC_API_URL: z.url().default("http://localhost:3000/api"),
})

export type Env = z.infer<typeof envSchema>

export const ENV = envSchema.parse(process.env)
