// Découpe un nom complet en prénom et nom : « Jean Pierre Dupont » → prénom « Jean »,
// nom « Pierre Dupont ». Un nom en un seul mot laisse le nom de famille vide. Sert quand
// on ne dispose que d'un nom complet (création du premier Admin, reprise des comptes
// existants) ; la fiche de l'employé garde ensuite les deux champs séparés.
export function splitFullName(fullName: string) {
  const [firstName = "", ...rest] = fullName.trim().split(/\s+/)
  return { firstName, lastName: rest.join(" ") }
}

export function joinFullName(person: { firstName: string; lastName: string }) {
  return `${person.firstName} ${person.lastName}`.trim()
}
