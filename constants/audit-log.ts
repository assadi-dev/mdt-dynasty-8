import { ACTIVITY } from "@/constants/activity"

// Textes de la page « Journal d'audit » (`/admin/audit-logs`), hors titre et description de page (ils viennent de `APP_PAGES`). Les
// libellés des catégories viennent du vocabulaire partagé du journal (`components/shared/AuditLog/audit-log-meta.ts`), ceux des
// actions et des champs du catalogue d'audit (rien n'est stocké : une reformulation vaut aussi pour l'historique).
export const AUDIT_LOG = {
  table: {
    label: "Journal d'audit",
  },
  // En-têtes des colonnes, aussi affichés dans le menu « Colonnes ».
  column: {
    date: "Date",
    author: "Auteur",
    action: "Action",
    type: "Type",
    category: "Catégorie",
  },
  // Le badge du type d'action (colonne « Type ») : création, modification, suppression, restauration, ou un événement (connexion, mot
  // de passe, déconnexion…).
  type: {
    created: "Création",
    updated: "Modification",
    deleted: "Suppression",
    restored: "Restauration",
    event: "Événement",
  },
  search: {
    label: "Rechercher dans le journal",
    placeholder: "Cible, auteur…",
  },
  // Le sélecteur de période : celui de « Mes activités » (« Actions faites pendant la période »), le même composant.
  period: ACTIVITY.period,
  // Le bouton « Filtres » et son panneau : l'auteur et la catégorie, à choix multiple (aucun coché = tous), comme le panneau de
  // Locations - Ventes.
  filter: {
    button: "Filtres",
    title: "Filtres",
    close: "Fermer les filtres",
    // Lu par les technologies d'assistance après « Filtres » : la pastille de 18 px est visuelle.
    active: (count: number) =>
      count === 1 ? ", 1 filtre actif" : `, ${count} filtres actifs`,
    author: { label: "Auteur", all: "Tous les auteurs" },
    category: { label: "Catégorie", all: "Toutes les catégories" },
    // « À restaurer » : les suppressions que rien n'a restaurées depuis (rôle système), un bouton à part de la barre d'outils.
    restorable: "À restaurer",
    // Vide le brouillon du panneau.
    clear: "Réinitialiser",
    apply: "Appliquer",
    // Efface la recherche et tous les filtres (l'état « aucun résultat »).
    reset: "Effacer les filtres",
  },
  // Une action sans employé (le seed, la reprise de la V1).
  system: "Système",
  empty: {
    title: "Aucune action",
    description: "Aucune action n'a été enregistrée sur la période choisie.",
    searchTitle: "Aucune action trouvée",
    searchDescription:
      "Aucune action ne correspond à la recherche ou aux filtres.",
  },
  // La fenêtre de détail d'une ligne.
  detail: {
    loading: "Chargement du détail",
    author: "Auteur",
    target: "Cible",
    noTarget: "Aucune cible",
    changes: "Modifications",
    input: "Saisie",
    snapshot: "Instantané de la fiche",
    context: "Contexte",
    deletedNotice:
      "Cette fiche est archivée, pas détruite : elle peut être restaurée par un administrateur.",
    // L'ampleur d'un texte riche : « 412 → 538 caractères ».
    chars: "caractères",
    richFormatOnly: "Seule la mise en forme a changé.",
    removed: "Retiré",
    added: "Ajouté",
    // « 3 ajoutées · 1 retirée »
    listSummary: {
      added: { one: "ajoutée", many: "ajoutées" },
      removed: { one: "retirée", many: "retirées" },
    },
    empty: "—",
    // La fin d'une suspension qui n'en a pas (`endedAt: null`).
    noEnd: "Sans fin",
    yes: "Oui",
    no: "Non",
    // Le contexte d'une ligne : la clé écrite par la feature, le libellé que la page lit.
    contextLabel: {
      commercialMode: "Mode",
      // Un changement de grade : les noms écrits en clair à côté des identifiants.
      previousRole: "Ancien grade",
      role: "Nouveau grade",
      // Une suspension d'employé : le motif, et ses dates (la fin absente : sans fin).
      reason: "Motif",
      startedAt: "Début",
      endedAt: "Fin",
      temporary: "Mot de passe temporaire",
      // Un rôle : celui dont on a copié les actions, et, à sa suppression, le rôle que reçoivent ses membres.
      copiedFrom: "Copié depuis",
      memberCount: "Membres concernés",
      reassignedTo: "Repris par le rôle",
      // Un secteur supprimé : les employés qui y étaient affectés et ne le sont plus.
      employeeCount: "Employés désaffectés",
      // Un lien utile : lien de l'agence (public) ou favori personnel.
      linkScope: "Portée",
    } as Record<string, string>,
    commercialMode: {
      sale: "Vente",
      rental: "Location",
    } as Record<string, string>,
    linkScope: {
      agency: "Lien de l'agence",
      personal: "Lien personnel",
    } as Record<string, string>,
    open: {
      client: "Ouvrir la fiche du client",
      property: "Ouvrir la fiche du bien",
    },
    error: "Impossible de charger le détail de cette action.",
    retry: "Réessayer",
    close: "Fermer",
  },
} as const
