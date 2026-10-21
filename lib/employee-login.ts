import { ACCOUNT_EMAIL_DOMAIN } from "@/core/accounts"

// Un texte réduit à des minuscules sans accent, des chiffres et des tirets
// (« Jean Marc » → « jean-marc », « Éloïse » → « eloise »).
export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

// La partie avant `@` de l'email proposé à un employé : `prenom.nom`. Vide si le prénom ou le nom
// ne donne rien. Lue par `toEmployeeEmail`.
export function toEmployeeLogin({
  firstName,
  lastName,
}: {
  firstName: string
  lastName: string
}) {
  const first = slugify(firstName)
  const last = slugify(lastName)
  return first && last ? `${first}.${last}` : ""
}

// L'email de connexion **proposé** à un employé : `prenom.nom@<ACCOUNT_EMAIL_DOMAIN>`. Une
// suggestion, pas une règle : l'utilisateur saisit l'email qu'il veut, seul son format est vérifié
// (`createEmployeeSchema`). Vide si le prénom ou le nom ne donne rien. Le formulaire d'ajout le
// pré-remplit pendant la saisie du nom ; le service le prend quand l'email manque.
export function toEmployeeEmail(person: {
  firstName: string
  lastName: string
}) {
  const login = toEmployeeLogin(person)
  return login ? `${login}@${ACCOUNT_EMAIL_DOMAIN}` : ""
}
