// Chiffres et séparateurs usuels d'un numéro RP (« 555-0142 »). Le serveur accepte ce format large : « Mon
// profil », le premier Admin et les clients saisissent un numéro entier.
export const PHONE_PATTERN = /^[0-9 ()+.-]+$/
export const PHONE_MAX_LENGTH = 20

// Les numéros de l'agence dans le jeu s'écrivent « 555-XXXX ». Les formulaires de la page Employés ne font
// saisir que ce qui suit le préfixe : « 555- » est affiché, verrouillé, puis posé à l'envoi (`toPhone`).
// La saisie n'est pas limitée en longueur : seuls les chiffres sont acceptés.
export const PHONE_PREFIX = "555"

// La seule borne, celle de l'API : le numéro entier (« 555- » compris) tient dans `PHONE_MAX_LENGTH`
// caractères. Elle n'est vérifiée qu'à la validation (un message sous le champ), pas à la frappe.
export const PHONE_SUFFIX_MAX_LENGTH =
  PHONE_MAX_LENGTH - (PHONE_PREFIX.length + 1)

// Ce qui a été saisi après le préfixe → le numéro envoyé : « 1728 » → « 555-1728 ».
export function toPhone(suffix: string) {
  return `${PHONE_PREFIX}-${suffix}`
}

// Le numéro enregistré → ce que montre le champ : « 555-1728 » → « 1728 ». Tolère les écritures d'un numéro
// entier (« 555 1728 », « (555) 1728 », « 5551728 »). Un numéro qui ne commence pas par le préfixe, ou qui
// n'a rien après lui (donnée ancienne, « 06 12 34 56 78 », vide) donne `""` : le champ reste vide et la
// modification demande un numéro valide, au lieu de réécrire en silence une valeur qu'on ne sait pas lire.
export function toPhoneSuffix(phone: string) {
  const digits = phone.replace(/\D/g, "")
  return digits.startsWith(PHONE_PREFIX) && digits.length > PHONE_PREFIX.length
    ? digits.slice(PHONE_PREFIX.length)
    : ""
}

// Un numéro entier collé : le préfixe, un séparateur, puis des chiffres (« 555-1728 », « 555 1728 »,
// « (555) 1728 », « 555.1728 »). Sans séparateur on ne peut pas dire où finit le préfixe : « 5551728 » est
// un numéro qui commence par 555 aussi bien qu'un numéro entier, il reste donc tel quel.
const FULL_NUMBER = new RegExp(
  `^\\s*\\(?${PHONE_PREFIX}\\)?[\\s.-]+(\\d[\\d\\s.-]*)$`
)

// Ce que le champ garde de la frappe : des chiffres, sans limite de nombre. Un numéro entier collé perd
// son préfixe, déjà à l'écran. Taper le séparateur ou une lettre ne fait rien : seuls les chiffres restent,
// si bien qu'un numéro qui commence comme le préfixe (« 5551 ») se tape sans que ses chiffres ne soient
// pris pour le préfixe.
export function normalizePhoneSuffix(input: string) {
  const fullNumber = FULL_NUMBER.exec(input)
  return (fullNumber ? fullNumber[1] : input).replace(/\D/g, "")
}
