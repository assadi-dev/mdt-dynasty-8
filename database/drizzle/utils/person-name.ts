import {
  ilike,
  sql,
  type AnyColumn,
  type SQL,
  type SQLWrapper,
} from "drizzle-orm"

// La recherche d'une personne par son nom, partagée par toutes les listes qui cherchent un prénom et un nom.
//
// Le prénom et le nom sont réunis en un seul texte, et chaque mot saisi s'y cherche séparément (la brique
// `paginations` découpe la saisie) : « Jean Dupont », « Dupont Jean », « dup jea » trouvent la même
// personne, noms composés compris. Les deux côtés sont comparés sans casse ni accents (« mephisto » trouve
// « Méphisto »), et toutes les apostrophes se valent (celle d'un téléphone, « O’Quin », trouve « O'Quin »).

// Un texte comme on le compare. `normalize(…, NFD)` sépare les lettres de leurs accents, la première
// expression les retire, la seconde ramène les apostrophes typographiques à l'apostrophe droite.
function foldedText(value: SQLWrapper | string): SQL {
  return sql`regexp_replace(regexp_replace(normalize(lower((${value})::text), NFD), '[\\u0300-\\u036f]', '', 'g'), '[\\u2018\\u2019\\u02bb\\u02bc\\u00b4\\u0060]', '''', 'g')`
}

// À mettre dans les colonnes cherchées d'une liste, à la place du prénom et du nom. `pattern` est le motif
// `ILIKE` d'un mot, jokers déjà échappés. `concat_ws` ignore une valeur absente (jointure gauche).
export function personNameSearch(person: {
  firstName: AnyColumn
  lastName: AnyColumn
}) {
  const fullName = sql`concat_ws(' ', ${person.firstName}, ${person.lastName})`
  return (pattern: string): SQL =>
    ilike(foldedText(fullName), foldedText(pattern))
}
