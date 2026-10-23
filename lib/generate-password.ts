// Lettres et chiffres sans ambiguïté à la lecture (ni 0/O, ni 1/l/I), et quelques symboles : le
// mot de passe se recopie à la main sans erreur.
const ALPHABET = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!#-@"

// Plus grand multiple de la taille de l'alphabet sous 256 : un octet au-delà est rejeté, pour que
// chaque caractère ait la même chance (sans biais de modulo).
const LIMIT = 256 - (256 % ALPHABET.length)

// Un mot de passe aléatoire de `length` caractères (12 par défaut, au-dessus des 8 exigés par
// `lib/password-policy.ts`), tiré par Web Crypto : utilisable dans le navigateur comme sur le
// serveur. Le formulaire d'ajout d'un employé le propose ; l'administrateur ne le choisit pas.
export function generatePassword(length = 12) {
  let password = ""
  while (password.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length))) {
      if (byte < LIMIT && password.length < length) {
        password += ALPHABET[byte % ALPHABET.length]
      }
    }
  }
  return password
}
