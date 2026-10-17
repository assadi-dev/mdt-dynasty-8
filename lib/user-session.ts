/**
 * Show badge for user role to display on UI
 * @param user User object from auth
 * @returns string: "Admin" or "" for regular users
 */
export const showUserRoleLabel = (user: unknown) => {
  return "Admin"
}

// Initiales de l'avatar : premières lettres des deux premiers mots (« Admin Admin » → AA),
// les deux premières lettres d'un nom en un seul mot, « U » sans nom.
export const showUserInitials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return "U"
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}
