// Politique de mot de passe : une longueur minimale, rien d'autre. Aucune règle de
// composition (majuscule, chiffre, symbole) ; la saisie reste libre, espaces compris, et
// n'est jamais « nettoyée » (pas de `trim`). Source unique, lue par Better Auth (changement
// et réinitialisation), le DTO du premier Admin et les formulaires.
export const MIN_PASSWORD_LENGTH = 8
export const PASSWORD_TOO_SHORT_MESSAGE = `${MIN_PASSWORD_LENGTH} caractères minimum.`
