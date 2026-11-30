// Textes de l'interface liés aux locations et ventes (`features/transactions/`), hors titre et
// description de page (ils viennent de `APP_PAGES`). Ne pas confondre avec `TRANSACTIONS`, les clés de
// requête.
export const TRANSACTION = {
  table: {
    label: "Liste des locations et ventes",
  },
  // En-têtes des colonnes, aussi affichés dans le menu « Colonnes ».
  column: {
    property: "Bien",
    price: "Prix · Mode",
    client: "Client",
    seller: "Vendeur",
    keyNumber: "N° clé",
    invoiceNumber: "N° facture",
    date: "Date",
    status: "Statut",
  },
  // Les cinq statuts de la V1 : un mot, jamais la couleur seule.
  status: {
    ongoing: "En cours",
    terminated: "Résilié",
    investigation: "Perquisition",
    missing: "Disparition",
    deceased: "Décès",
  },
  // Ce que dit la case d'une cellule sans valeur (pas de facture).
  noValue: "—",
  search: {
    label: "Rechercher une location ou une vente",
    placeholder: "Rechercher un bien, un client, un n° de clé…",
  },
  filter: {
    button: "Filtres",
    title: "Filtres",
    close: "Fermer les filtres",
    // Lu par les technologies d'assistance après « Filtres » : la pastille de 18 px est visuelle.
    active: (count: number) =>
      count === 1 ? ", 1 filtre actif" : `, ${count} filtres actifs`,
    category: { label: "Catégorie", all: "Toutes les catégories" },
    type: { label: "Type", all: "Tous les types" },
    // Le secteur de la marge (choix multiple, aucun coché = tous), dont « Sans secteur ».
    zone: { label: "Secteur", all: "Tous les secteurs", none: "Sans secteur" },
    status: { label: "Statut", all: "Tous les statuts" },
    reset: "Réinitialiser",
    apply: "Appliquer",
  },
  success: {
    create: "Location ou vente enregistrée.",
    update: "Location ou vente modifiée.",
    delete: "Location ou vente supprimée.",
    deleteMany: "Locations et ventes supprimées.",
    setStatusMany: "Statuts modifiés.",
  },
  error: {
    create: "Impossible d'enregistrer la location ou la vente.",
    update: "Impossible de modifier la location ou la vente.",
    delete: "Impossible de supprimer la location ou la vente.",
    deleteMany: "Impossible de supprimer les locations et ventes.",
    setStatusMany: "Impossible de modifier les statuts.",
  },
  // Le toast d'une action multiple dont une partie seulement a réussi.
  partial: {
    deleteMany: "Certaines locations ou ventes n'ont pas pu être supprimées.",
    setStatusMany:
      "Le statut de certaines locations ou ventes n'a pas pu être modifié.",
  },
  // La confirmation de suppression, pour une transaction (action de ligne) comme pour plusieurs
  // (sélection).
  dialog: {
    deleteTitle: "Supprimer cette location ou vente ?",
    deleteManyTitle: "Supprimer",
    plural: "locations ou ventes",
    deleteDescription:
      "Elle sera retirée de la liste. Le bien ne change pas de disponibilité.",
    deleteManyDescription:
      "Elles seront retirées de la liste. Les biens ne changent pas de disponibilité.",
    others: "autres",
  },
  // La fenêtre de choix du statut : le clic sur la pastille d'une ligne comme l'action groupée de la sélection.
  statusDialog: {
    title: "Changer le statut",
    manyTitle: (count: number) =>
      `Changer le statut de ${count} locations ou ventes`,
    description:
      "Un statut autre que « En cours » met fin au contrat dans les statistiques ; « En cours » le relance.",
    label: "Nouveau statut",
    placeholder: "Choisir un statut",
    // Le statut qu'ont déjà toutes les transactions visées.
    current: "Actuel",
  },
  button: {
    create: "Ajouter",
    previous: "Précédent",
    next: "Suivant",
    submitCreate: "Enregistrer",
    submitUpdate: "Enregistrer",
    saving: "Enregistrement…",
    delete: "Supprimer",
    deleting: "Suppression…",
    deleteMany: "Supprimer",
    setStatus: "Changer le statut",
    apply: "Appliquer",
    applying: "Application…",
  },
  // La pastille de statut d'une ligne, cliquable avec le droit de modifier.
  statusButton: (name: string, status: string) =>
    `Changer le statut de ${name} (actuel : ${status})`,
  // Le menu « ⋮ » d'une ligne, dans l'ordre d'affichage (la suppression en dernier).
  rowAction: {
    edit: "Modifier",
    delete: "Supprimer",
  },
  // La fenêtre en trois étapes (maquette `DKaWZ`, `bZR8z`, `IJQ5o`) : ajout et modification.
  form: {
    createTitle: "Nouvelle location / vente",
    editTitle: "Modifier la location / vente",
    // « Étape 1 sur 3 — Client, bien et taxes » : le sous-titre de la fenêtre.
    stepOf: (step: number, count: number, name: string) =>
      `Étape ${step} sur ${count} — ${name}`,
    stepsLabel: "Étapes de la location ou vente",
    steps: {
      parties: "Client, bien et taxes",
      transaction: "Transaction",
      summary: "Récapitulatif",
    },
    required: "* Champ obligatoire",
    summaryReminder: "La marge et les taxes sont figées à l'enregistrement.",
    summaryReminderEdit:
      "La marge et les taxes non changées gardent leurs taux d'origine.",
    client: {
      label: "Client",
      placeholder: "Rechercher un client",
      empty: "Aucun client trouvé.",
      loadError: "Impossible de charger les clients.",
      phone: "téléphone de la fiche client",
      noPhone: "Pas de téléphone sur la fiche client",
    },
    property: {
      label: "Bien immobilier",
      placeholder: "Rechercher un bien",
      empty: "Aucun bien en ligne trouvé.",
      loadError: "Impossible de charger les biens.",
      // Le titre du groupe des biens qui n'ont aucun type de propriété (facultatif).
      noType: "Sans type",
      // En modification, le bien de la transaction quand la liste ne le propose pas (hors ligne ou supprimé).
      recordedGroup: "Bien actuel",
      // Un bien en ligne mais pas disponible est listé, grisé : il ne peut être ni loué ni vendu.
      unavailable: "Indisponible",
    },
    taxes: {
      label: "Taxes",
      optional: "Facultatif",
      placeholder: "Choisir des taxes",
      hint: "Choisissez les taxes qui s'appliquent : elles s'ajoutent au prix après la marge.",
      empty: "Aucune taxe n'est définie dans Marges et taxes.",
      noResult: "Aucune taxe trouvée.",
      remove: (name: string) => `Retirer ${name}`,
      // Les taxes choisies au-delà des trois jetons affichés : « +2 autres ».
      more: (count: number) => `+${count} ${count > 1 ? "autres" : "autre"}`,
      loadError: "Impossible de charger les taxes.",
      // En modification, la description d'une taxe déjà sur la transaction.
      recorded: "Taux enregistré sur cette location ou vente",
    },
    transactionType: {
      label: "Type de transaction",
      placeholder: "Choisir un type de transaction",
      hint: "Seuls les types que ce bien accepte sont proposés. Le type choisit le prix de départ (loyer ou prix de vente).",
      noProperty: "Choisissez d'abord un bien (étape 1).",
      none: "Ce bien n'accepte aucun des types de transaction définis dans Marges et taxes.",
      loadError: "Impossible de charger les types de transaction.",
    },
    commercialMode: {
      rental: "Location",
      sale: "Vente",
    },
    basePrice: {
      label: "Prix de base",
      edit: "Modifier",
      reset: "Reprendre le prix du bien",
      inputLabel: "Prix de base négocié",
      source: {
        rental: "Loyer du bien",
        sale: "Prix de vente du bien",
        negotiated: "Prix négocié",
        recorded: "Prix enregistré",
      },
      noType: "Choisissez un type de transaction pour afficher le prix.",
      hint: "Repris du bien selon le type ; modifiable pour un prix négocié.",
    },
    status: { label: "Statut" },
    invoiceNumber: {
      label: "N° de facture",
      placeholder: "Facultatif",
    },
    keyCount: {
      label: "Nombre de clés",
      decrease: "Retirer une clé",
      increase: "Ajouter une clé",
    },
    keyNumber: {
      label: "Numéro de la clé",
      placeholder: "Ex. 21",
    },
    totalPrice: "Prix total",
    summary: {
      partiesTitle: "Parties et transaction",
      priceTitle: "Prix détaillé",
      client: "Client",
      property: "Bien",
      keys: "Clés",
      keysValue: (count: number, number: string) =>
        `${count} ${count > 1 ? "clés" : "clé"} · n° ${number}`,
      invoice: "Facture",
      noInvoice: "Aucune",
      basePrice: "Prix du bien",
      margin: "Marge",
      subtotal: "Sous-total",
      // Sur quoi une taxe se calcule : le sous-total quand il est affiché, sinon le prix du bien.
      taxOfSubtotal: "du sous-total",
      taxOfBase: "du prix du bien",
      // Une taxe fixe ne se calcule sur rien : son montant s'ajoute tel quel.
      taxFixed: "montant fixe",
      // Au-delà de trois taxes, le récapitulatif les regroupe sur une ligne que l'on déplie : « Taxes (4) ».
      taxesGroup: (count: number) => `Taxes (${count})`,
      total: "Total",
    },
  },
  empty: {
    title: "Aucune location ni vente",
    description: "Les locations et ventes enregistrées apparaîtront ici.",
    searchTitle: "Aucun résultat",
    searchDescription:
      "Aucune location ou vente ne correspond à votre recherche ou à vos filtres.",
    resetFilters: "Effacer la recherche et les filtres",
  },
} as const
