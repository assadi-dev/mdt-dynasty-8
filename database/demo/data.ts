// Données fictives du seed de démo (`pnpm db:seed-demo`). Toutes les photos sont celles de la maquette :
// `maquette/images/` (images générées des biens et des décorateurs) et `maquette/images/trombinoscope/` (employés).
// Aucun nom, téléphone ni adresse n'est réel.
import type { PropertyCommercialMode } from "@/features/properties/dto/schema"

// Une image générée de la maquette, par la fin de son nom (`generated-<id>.png`).
export const generated = (id: string) => `maquette/images/generated-${id}.png`
const trombi = (name: string) => `maquette/images/trombinoscope/${name}.png`

// ─── Employés ────────────────────────────────────────────────────────────────────────────────────────────────────
// Le trombinoscope de la maquette : un portrait par employé (fichier « nom-prénom »). Compte `prenom.nom@dynasty8.us`,
// mot de passe `DEMO_PASSWORD`. `role` : le nom d'un rôle existant (créé par `pnpm db:seed`).
export const DEMO_PASSWORD = "Demo-Dynasty8"

export type DemoEmployee = {
  firstName: string
  lastName: string
  gender: "male" | "female"
  role: "Patron" | "Manageur" | "Employé" | "Stagiaire"
  phone: string
  birthDate: string
  zone: "Nord" | "Sud"
  photo: string
}

export const DEMO_EMPLOYEES: DemoEmployee[] = [
  {
    firstName: "Dominic",
    lastName: "Weston",
    gender: "male",
    role: "Patron",
    phone: "555-0101",
    birthDate: "1988-03-14",
    zone: "Nord",
    photo: trombi("weston-dominic"),
  },
  {
    firstName: "Selina",
    lastName: "Hunter",
    gender: "female",
    role: "Manageur",
    phone: "555-0102",
    birthDate: "1991-07-02",
    zone: "Sud",
    photo: trombi("hunter-selina"),
  },
  {
    firstName: "Romy",
    lastName: "Lyons",
    gender: "female",
    role: "Employé",
    phone: "555-0103",
    birthDate: "1994-11-23",
    zone: "Nord",
    photo: trombi("lyons-romy"),
  },
  {
    firstName: "Serena",
    lastName: "Sexton",
    gender: "female",
    role: "Employé",
    phone: "555-0104",
    birthDate: "1996-01-09",
    zone: "Sud",
    photo: trombi("sexton-serena"),
  },
  {
    firstName: "Willy",
    lastName: "Callahan",
    gender: "male",
    role: "Employé",
    phone: "555-0105",
    birthDate: "1990-05-30",
    zone: "Nord",
    photo: trombi("callahan-willy"),
  },
  {
    firstName: "Spencer",
    lastName: "Dante",
    gender: "male",
    role: "Employé",
    phone: "555-0106",
    birthDate: "1993-09-18",
    zone: "Sud",
    photo: trombi("dante-spencer"),
  },
  {
    firstName: "Leon",
    lastName: "Bad",
    gender: "male",
    role: "Stagiaire",
    phone: "555-0107",
    birthDate: "2000-12-05",
    zone: "Nord",
    photo: trombi("bad-leon"),
  },
]

// ─── Décorateurs ─────────────────────────────────────────────────────────────────────────────────────────────────
// Huit portraits de studio ; chacun a trois réalisations prises dans `WORK_POOL` (les intérieurs de la maquette).
export type DemoDecorator = {
  firstName: string
  lastName: string
  phone: string
  email: string
  experience: string
  averageCreationTime: string
  decorationType: string
  photo: string
}

export const DEMO_DECORATORS: DemoDecorator[] = [
  {
    firstName: "Camille",
    lastName: "Roche",
    phone: "555-0201",
    email: "camille.roche@atelier-roche.us",
    experience: "8 ans, hôtels particuliers et villas",
    averageCreationTime: "3 jours",
    decorationType: "Contemporain chaleureux",
    photo: generated("1788254108061"),
  },
  {
    firstName: "Étienne",
    lastName: "Marchand",
    phone: "555-0202",
    email: "etienne.marchand@marchand-interieurs.us",
    experience: "15 ans, décoration de prestige",
    averageCreationTime: "5 jours",
    decorationType: "Classique revisité",
    photo: generated("1788254108305"),
  },
  {
    firstName: "Théo",
    lastName: "Brandt",
    phone: "555-0203",
    email: "theo.brandt@brandt-studio.us",
    experience: "6 ans, bureaux et lofts",
    averageCreationTime: "2 jours",
    decorationType: "Moderne épuré",
    photo: generated("1788254108501"),
  },
  {
    firstName: "Inès",
    lastName: "Moreau",
    phone: "555-0204",
    email: "ines.moreau@moreau-deco.us",
    experience: "10 ans, intérieurs colorés",
    averageCreationTime: "4 jours",
    decorationType: "Éclectique",
    photo: generated("1788254108964"),
  },
  {
    firstName: "Julien",
    lastName: "Vasseur",
    phone: "555-0205",
    email: "julien.vasseur@vasseur-design.us",
    experience: "12 ans, appartements haussmanniens",
    averageCreationTime: "4 jours",
    decorationType: "Haussmannien",
    photo: generated("1788254471396"),
  },
  {
    firstName: "Léa",
    lastName: "Fontaine",
    phone: "555-0206",
    email: "lea.fontaine@fontaine-maison.us",
    experience: "7 ans, maisons de campagne",
    averageCreationTime: "3 jours",
    decorationType: "Méditerranéen",
    photo: generated("1788254471484"),
  },
  {
    firstName: "Amira",
    lastName: "Souad",
    phone: "555-0207",
    email: "amira.souad@souad-interieurs.us",
    experience: "9 ans, suites et penthouses",
    averageCreationTime: "5 jours",
    decorationType: "Art déco",
    photo: generated("1788254471798"),
  },
  {
    firstName: "Marcus",
    lastName: "Reyes",
    phone: "555-0208",
    email: "marcus.reyes@reyes-architecture.us",
    experience: "14 ans, rénovation et architecture d'intérieur",
    averageCreationTime: "7 jours",
    decorationType: "Minimaliste",
    photo: generated("1788254471862"),
  },
]

// Les intérieurs de la maquette : les réalisations des décorateurs (trois chacun, en tournant dans cette liste).
export const WORK_POOL = [
  generated("1788253582232"),
  generated("1788253582247"),
  generated("1788254404648"),
  generated("1788254404742"),
  generated("1788254404719"),
  generated("1788253598348"),
]
export const WORKS_PER_DECORATOR = 3

// ─── Biens ───────────────────────────────────────────────────────────────────────────────────────────────────────
// `category` et `type` : des noms que `pnpm db:seed` crée. La première photo est la couverture. L'accroche tient
// en 50 caractères au plus (`PROPERTY_TAGLINE_MAX_LENGTH`). Les prix sont ceux du mode, en dollars.
export type DemoProperty = {
  name: string
  tagline: string
  category: string
  type: string | null
  description: string
  address: string | null
  map: { x: number; y: number } | null
  commercialMode: PropertyCommercialMode
  rentalPrice: number | null
  salePrice: number | null
  isFurnished: boolean
  chestCapacity: number | null
  isAvailable: boolean
  photos: string[]
}

export const DEMO_PROPERTIES: DemoProperty[] = [
  {
    name: "Villa Falaise",
    tagline: "Villa suspendue au-dessus de l'océan",
    category: "Prestige Nord",
    type: "Villas",
    description:
      "Une villa d'architecte accrochée à la falaise, face au soleil couchant.\n\n- Piscine à débordement\n- Grandes baies vitrées\n- Terrasses sur trois niveaux\n- Garage 6 places",
    address: "12 Cliffside Drive, Pacific Bluffs",
    map: { x: -1980, y: -450 },
    commercialMode: "both",
    rentalPrice: 18000,
    salePrice: 2450000,
    isFurnished: true,
    chestCapacity: 5000,
    isAvailable: true,
    photos: [generated("1788253531079"), generated("1788253581375")],
  },
  {
    name: "Villa Horizon",
    tagline: "Architecture blanche et piscine sur la mer",
    category: "Prestige Sud",
    type: "Villas",
    description:
      "Lignes pures, volumes généreux et piscine qui prolonge l'horizon.\n\n- 5 chambres\n- Cuisine ouverte\n- Piscine chauffée",
    address: "88 Marina View, Del Perro",
    map: { x: -1450, y: -1020 },
    commercialMode: "sale",
    rentalPrice: null,
    salePrice: 1890000,
    isFurnished: false,
    chestCapacity: 3000,
    isAvailable: true,
    photos: [generated("1788254062283"), generated("1788254347599")],
  },
  {
    name: "Villa Obsidienne",
    tagline: "Villa contemporaine noire au cœur des bois",
    category: "Prestige Nord",
    type: "Villas",
    description:
      "Une villa sombre et élégante, cachée dans la verdure, avec piscine et éclairages intégrés.",
    address: "4 Pinewood Lane, Vinewood Hills",
    map: { x: 420, y: 880 },
    commercialMode: "both",
    rentalPrice: 15000,
    salePrice: 1750000,
    isFurnished: true,
    chestCapacity: 4000,
    isAvailable: true,
    photos: [generated("1788254062618"), generated("1788254061321")],
  },
  {
    name: "Domaine des Cyprès",
    tagline: "Domaine provençal entre cyprès et lavande",
    category: "Prestige Sud",
    type: "Villas",
    description:
      "Un domaine en pierre dorée, allée de cyprès et jardin de lavande. Le calme absolu à deux pas de la ville.",
    address: "1 Chemin des Cyprès, Chumash",
    map: { x: -3050, y: 520 },
    commercialMode: "sale",
    rentalPrice: null,
    salePrice: 2100000,
    isFurnished: false,
    chestCapacity: 6000,
    isAvailable: true,
    photos: [generated("1788265780735"), generated("1788254404008")],
  },
  {
    name: "Villa Solaria",
    tagline: "Villa en pierre et piscine au coucher du soleil",
    category: "Prestige Sud",
    type: "Villas",
    description:
      "Façade en pierre, cyprès et piscine suspendue sur la baie : la villa idéale pour recevoir.",
    address: "27 Sunset Terrace, Chumash",
    map: { x: -3180, y: 430 },
    commercialMode: "both",
    rentalPrice: 12500,
    salePrice: 1450000,
    isFurnished: true,
    chestCapacity: 2500,
    isAvailable: false,
    photos: [generated("1788254404123"), generated("1788255567522")],
  },
  {
    name: "Maison Maple Drive",
    tagline: "Maison de famille en briques, jardin et garage",
    category: "Maisons Ouvertes Sud",
    type: "Villas",
    description:
      "Une maison de famille classique dans un quartier résidentiel calme.\n\n- 3 chambres\n- Jardin clos\n- Garage 2 places",
    address: "14 Maple Drive, Mirror Park",
    map: { x: 1050, y: -520 },
    commercialMode: "both",
    rentalPrice: 3500,
    salePrice: 420000,
    isFurnished: false,
    chestCapacity: 800,
    isAvailable: true,
    photos: [generated("1788254061223")],
  },
  {
    name: "Maison des Palmiers",
    tagline: "Maison balnéaire entre palmiers et pelouse",
    category: "Maisons Ouvertes Sud",
    type: "Villas",
    description:
      "À deux minutes de la plage, une maison lumineuse avec cheminée, véranda et garage double.",
    address: "6 Palm Street, Vespucci Beach",
    map: { x: -1230, y: -1560 },
    commercialMode: "rental",
    rentalPrice: 4200,
    salePrice: null,
    isFurnished: true,
    chestCapacity: null,
    isAvailable: true,
    photos: [generated("1788254061626")],
  },
  {
    name: "Cottage d'Automne",
    tagline: "Cottage de charme sous les érables",
    category: "Maisons Grapeseed",
    type: "Villas",
    description:
      "Petit cottage en bois blanc, porche couvert et jardin fleuri. Idéal pour une première installation.",
    address: "3 Orchard Road, Grapeseed",
    map: { x: 2460, y: 4780 },
    commercialMode: "rental",
    rentalPrice: 2200,
    salePrice: null,
    isFurnished: false,
    chestCapacity: null,
    isAvailable: true,
    photos: [generated("1788254062095")],
  },
  {
    name: "Maison des Remparts",
    tagline: "Maison de pierre dans une ruelle ancienne",
    category: "Maisons Grapeseed",
    type: "Villas",
    description:
      "Au cœur d'un village de pierre, une maison de caractère avec vue sur la vallée.",
    address: "9 Rue des Remparts, Grapeseed",
    map: { x: 2530, y: 4710 },
    commercialMode: "sale",
    rentalPrice: null,
    salePrice: 560000,
    isFurnished: false,
    chestCapacity: 1200,
    isAvailable: true,
    photos: [generated("1788265780395")],
  },
  {
    name: "Penthouse Belvédère",
    tagline: "Penthouse avec rooftop et vue sur la ville",
    category: "Suite",
    type: "Appartements",
    description:
      "Le dernier étage : salon double hauteur, rooftop avec foyer extérieur et vue à 360° sur la ville de nuit.",
    address: "1 Belvedere Tower, Downtown Vinewood",
    map: { x: 190, y: -240 },
    commercialMode: "both",
    rentalPrice: 9500,
    salePrice: 1250000,
    isFurnished: true,
    chestCapacity: 2000,
    isAvailable: true,
    photos: [
      generated("1788254404719"),
      generated("1788253582232"),
      generated("1788253582247"),
    ],
  },
  {
    name: "Loft Atelier Sud",
    tagline: "Loft industriel aux grandes verrières",
    category: "Appartement",
    type: "Appartements",
    description:
      "Volumes industriels, briques apparentes et verrières d'atelier : un loft pour travailler et vivre.",
    address: "55 Foundry Street, La Mesa",
    map: { x: 880, y: -1260 },
    commercialMode: "rental",
    rentalPrice: 5200,
    salePrice: null,
    isFurnished: true,
    chestCapacity: null,
    isAvailable: true,
    photos: [generated("1788254404742")],
  },
  {
    name: "Duplex Horizon",
    tagline: "Duplex lumineux face à la mer",
    category: "Appartement",
    type: "Appartements",
    description:
      "Deux niveaux ouverts sur la mer, mezzanine et grande terrasse : le duplex le plus lumineux de la côte.",
    address: "31 Ocean Front, Del Perro",
    map: { x: -1610, y: -1090 },
    commercialMode: "both",
    rentalPrice: 4800,
    salePrice: 640000,
    isFurnished: true,
    chestCapacity: 1000,
    isAvailable: true,
    photos: [generated("1788254404648")],
  },
  {
    name: "Hôtel Vasseur",
    tagline: "Immeuble haussmannien, bureaux et réceptions",
    category: "Bureau",
    type: "Bureau",
    description:
      "Un immeuble de caractère, façade en pierre et balcons ouvragés, idéal pour des bureaux de prestige.",
    address: "2 Avenue Vasseur, Rockford Hills",
    map: { x: -560, y: 270 },
    commercialMode: "rental",
    rentalPrice: 7800,
    salePrice: null,
    isFurnished: false,
    chestCapacity: 4000,
    isAvailable: true,
    photos: [generated("1788265779996")],
  },
  {
    name: "Marina Club Suite",
    tagline: "Suite sur le port, terrasse et vue sur les yachts",
    category: "Suite",
    type: "Appartements",
    description:
      "Une terrasse sur le port, ses yachts et ses soirées : la suite idéale pour recevoir.",
    address: "Quai 4, Marina Pier",
    map: { x: -810, y: -1470 },
    commercialMode: "rental",
    rentalPrice: 6500,
    salePrice: null,
    isFurnished: true,
    chestCapacity: null,
    isAvailable: true,
    photos: [generated("1788265779848"), generated("1788253598348")],
  },
]

// ─── Clients et transactions ─────────────────────────────────────────────────────────────────────────────────────
// Trois clients fictifs et trois locations / ventes, passées au nom du Patron de `DEMO_EMPLOYEES` (le vendeur est
// l'employé connecté). `invoiceNumber` (« DEMO-001 »…) sert de repère : une transaction qui le porte déjà n'est pas
// recréée. `type` et `taxes` sont des noms que `pnpm db:seed` (types) et la base locale (taxes) contiennent.
export const DEMO_SELLER = "Dominic Weston"

export type DemoClient = {
  firstName: string
  lastName: string
  gender: "male" | "female"
  phone: string
}

export const DEMO_CLIENTS: DemoClient[] = [
  { firstName: "Mason", lastName: "Reed", gender: "male", phone: "555-0301" },
  {
    firstName: "Ava",
    lastName: "Sinclair",
    gender: "female",
    phone: "555-0302",
  },
  { firstName: "Tyler", lastName: "Vance", gender: "male", phone: "555-0303" },
]

export type DemoTransaction = {
  invoiceNumber: string
  client: string // « Prénom Nom » d'un client de `DEMO_CLIENTS`
  property: string // le nom d'un bien de `DEMO_PROPERTIES`
  type: string // le nom d'un type de transaction
  basePrice?: number // un prix négocié ; absent : celui du bien
  taxes: string[]
  status: "ongoing" | "terminated"
  keyCount: number
  keyNumber: string
}

export const DEMO_TRANSACTIONS: DemoTransaction[] = [
  {
    invoiceNumber: "DEMO-001",
    client: "Mason Reed",
    property: "Villa Horizon",
    type: "Ventes LS",
    taxes: ["TVA"],
    status: "terminated",
    keyCount: 2,
    keyNumber: "VH-1042",
  },
  {
    invoiceNumber: "DEMO-002",
    client: "Ava Sinclair",
    property: "Maison Maple Drive",
    type: "Location LS",
    taxes: ["TVA"],
    status: "ongoing",
    keyCount: 1,
    keyNumber: "MD-2217",
  },
  {
    invoiceNumber: "DEMO-003",
    client: "Tyler Vance",
    property: "Loft Atelier Sud",
    type: "Location LS",
    basePrice: 4900,
    taxes: ["Tennis"],
    status: "ongoing",
    keyCount: 2,
    keyNumber: "LA-3380",
  },
]
