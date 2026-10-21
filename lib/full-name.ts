// Découpe un nom complet en prénom et nom : « Jean Pierre Dupont » → prénom « Jean »,
// nom « Pierre Dupont ». Un nom en un seul mot laisse le nom de famille vide. Sert quand
// on ne dispose que d'un nom complet (création du premier Admin, reprise des comptes
// existants) ; la fiche de l'employé garde ensuite les deux champs séparés.
export function splitFullName(fullName: string) {
  const [firstName = "", ...rest] = fullName.trim().split(/\s+/)
  return { firstName, lastName: rest.join(" ") }
}

// Une personne (employé, client, compte) : son prénom et son nom, les deux seuls champs que
// l'affichage d'un nom lit. Tout objet qui les porte convient (`Employee`, `Client`…).
export type PersonName = { firstName: string; lastName: string }

// **Le format d'affichage du nom d'une personne, partout : « Prénom Nom »** (« Dominic Weston »).
// Listes, cartes, titres, fenêtres, libellés d'accessibilité, toasts : aucun écran n'assemble
// `lastName` et `firstName` lui-même, il appelle cette fonction. Le nom du compte de connexion
// (`user.name`) est écrit avec elle : ce qui s'affiche à côté de l'avatar est donc le même texte.
// Un nom de famille vide ne laisse pas d'espace parasite (« Admin »).
export function toFullName({ firstName, lastName }: PersonName) {
  return `${firstName} ${lastName}`.trim()
}

// Les initiales d'une personne, dans l'ordre du nom affiché : première lettre du prénom, puis du
// nom (« Dominic Weston » → DW). Un prénom en deux mots reste lisible : « Joseph Merlin » + « Gates »
// → JG. Pour un nom complet sans prénom ni nom séparés (la session), `showUserInitials`.
export function toInitials({ firstName, lastName }: PersonName) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
}
