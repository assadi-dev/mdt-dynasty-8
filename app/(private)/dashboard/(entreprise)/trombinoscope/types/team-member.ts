// Ce que l'utilisateur connecté peut faire depuis le trombinoscope, calculé côté serveur
// (`services/team-members.abilities.ts`). La liste n'exige qu'une session ; seule la fenêtre de fiche
// d'un membre dépend d'un droit.
export type TeamMemberAbilities = {
  // Lire la fiche entière (IBAN, date de naissance, affectation, compte) : `employee:read`. Sans lui, la
  // fenêtre ne montre que ce que la carte affiche déjà.
  canReadEmployee: boolean
}
