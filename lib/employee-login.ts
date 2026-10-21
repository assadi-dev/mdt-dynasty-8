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

// L'identifiant proposé à un employé, la partie avant `@` : `prenom.nom`. Vide si le prénom ou le
// nom ne donne rien. Le formulaire d'ajout le pré-remplit pendant la saisie du nom ; le service le
// prend quand l'identifiant manque.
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

// L'email de connexion d'un employé : son identifiant, au domaine verrouillé de l'agence
// (`<login>@<ACCOUNT_EMAIL_DOMAIN>`).
export function toEmployeeEmail(login: string) {
  return `${login}@${ACCOUNT_EMAIL_DOMAIN}`
}
