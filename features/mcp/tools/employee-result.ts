import type { Employee } from "@/features/employees/dto/schema"

// La fiche telle que l'assistant la lit : la fiche entière, IBAN, date de naissance et identifiant de connexion compris
// (`employee:read`, comme la page Employés). La photo est la seule exception : son adresse signée est un accès temporaire
// au stockage, inutile à un modèle ; il apprend seulement qu'il y en a une.
export function employeeResult({ photoId, photoUrl, ...employee }: Employee) {
  void photoUrl
  return { ...employee, hasPhoto: photoId !== null }
}
