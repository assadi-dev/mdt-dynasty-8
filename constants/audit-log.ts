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
  filter: {
    author: {
      label: "Filtrer par auteur",
      all: "Tous les auteurs",
      search: "Rechercher un auteur…",
      empty: "Aucun auteur trouvé.",
    },
    category: {
      label: "Filtrer par catégorie",
      all: "Toutes les catégories",
      search: "Rechercher une catégorie…",
      empty: "Aucune catégorie trouvée.",
    },
    // « À restaurer » : les suppressions que rien n'a restaurées depuis (rôle système).
    restorable: "À restaurer",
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
    yes: "Oui",
    no: "Non",
    // Le contexte d'une ligne : la clé écrite par la feature, le libellé que la page lit.
    contextLabel: {
      commercialMode: "Mode",
      temporary: "Mot de passe temporaire",
    } as Record<string, string>,
    commercialMode: {
      sale: "Vente",
      rental: "Location",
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
