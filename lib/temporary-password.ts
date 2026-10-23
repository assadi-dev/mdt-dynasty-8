import { generateRandomString } from "better-auth/crypto"

// Mot de passe temporaire : 20 caractères alphanumériques, source cryptographique. Celui qui l'a
// demandé le voit une seule fois. Serveur seulement : ne pas l'importer d'un composant client
// (`lib/password-policy.ts`, lui, sert aux formulaires).
export function generateTemporaryPassword() {
  return generateRandomString(20, "a-z", "A-Z", "0-9")
}
