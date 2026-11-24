# Serveur MCP

Premier essai en place, **migration `0038` générée et non appliquée** · 24/11/2026 · `features/mcp/`, `app/api/mcp/`, `app/.well-known/`, `app/(public)/autorisation/`

Les assistants IA (Claude, ChatGPT…) lisent les données de l'agence par le protocole MCP, au nom d'un employé.

## Décision

- **Une route HTTP dans l'app** : `POST /api/mcp`, pas un processus stdio séparé. Un serveur stdio n'aurait pas de session, donc pas de RBAC :
  les outils appellent les `services.ts` des features, qui vérifient la session, le rôle et la permission comme pour un employé connecté.
  Aucune règle métier n'est écrite dans `features/mcp/`.
- **Authentification : OAuth 2.1 par Better Auth** (1.7.27 : plugins `jwt()`, `mcp()` de `@better-auth/mcp` et `cimd()` de `@better-auth/cimd`),
  chaque employé autorise l'assistant avec **son** compte, son rôle fait les droits. Raison (vérifiée le 24/11/2026) : Claude accepte aussi des
  en-têtes fixes (« Request headers » du connecteur), mais c'est un identifiant partagé ; **ChatGPT (mode développeur) n'accepte qu'OAuth**, aucune
  authentification, ou « mixte ». Une clé d'API par compte ne couvrirait donc que Claude, sans RBAC par personne.
- **Parcours** : l'assistant découvre le serveur (`/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server/api/auth`),
  s'identifie par une adresse (Client ID Metadata Document, pas d'inscription préalable), envoie l'employé sur `/connexion` puis sur la page
  d'autorisation **`/autorisation`**, et reçoit un jeton JWT lié à la ressource `${BETTER_AUTH_URL}/api/mcp` (audience).
  `requireMcpAuth` vérifie signature, émetteur, audience et expiration, et répond lui-même 401 / 403.
- **Identité** : `AccountsServicesImpl.runAsUser(userId, run)` pose le `sub` du jeton dans un `AsyncLocalStorage` ; `getCurrentUser` le lit à la
  place du cookie. Même contrôle qu'une session : compte archivé, suspendu, inconnu → `UnauthenticatedError` ; rôle et permissions inchangés.
  **Seul `getCurrentUser` le lit** : les actions sensibles du compte (mot de passe, sessions, suppression) passent par `requireActiveSession`,
  qui exige toujours le cookie : un jeton d'assistant ne peut pas les faire. Un identifiant vide ne retombe jamais sur le cookie.
- **Protocole** : `createMcpHandler` du SDK v2 (`@modelcontextprotocol/server`) **garde `legacy: "stateless"`** (défaut) : il sert le protocole
  2026-07-28 et aussi celui de 2025, sans session. La doc de Better Auth montre `legacy: "reject"` ; on ne l'a pas repris, parce qu'on ne sait pas
  si Claude et ChatGPT ont quitté le protocole 2025.
- **Outils, lecture seule** (`readOnlyHint`) : entrées décrites pour le modèle (`describe`), schémas plats distincts de ceux des features
  (`listClientsSchema` accepte du texte de query string et passe par des `pipe`, que le modèle n'envoie pas ; le service revalide) ; 10 éléments
  par page par défaut, 50 au plus ; une erreur de refus (4xx) devient un résultat `isError` lisible, une panne reste générique et part dans
  les journaux. **Livré : `list_clients`.** À faire : `get_client`, `list_transactions` (filtres : statuts, mode, types, secteurs, catégorie,
  type de bien, client, bien, vendeur), `get_transaction`, `list_client_transactions` (`collectionsByClient`), et **`get_filter_options`** :
  les filtres prennent des identifiants qu'un agent ne peut pas deviner, l'outil rend statuts, modes, secteurs, types et catégories avec leurs id et nom.
- **Base** : `0038_serveur_mcp.sql`, 8 tables ajoutées (`jwks`, `oauth_client`, `oauth_resource`, `oauth_client_resource`, `oauth_refresh_token`,
  `oauth_access_token`, `oauth_consent`, `oauth_client_assertion`), aucune table existante modifiée. `schemas/auth.ts` : tables telles que générées
  (`pnpm dlx auth@latest generate`, écrit dans un fichier à part puis fusionné pour ne pas écraser les ajouts à la main).

## Exceptions aux conventions

- `convention-api.md` : `app/api/mcp/route.ts` n'exporte que `POST` et laisse `requireMcpAuth` et le transport gérer leurs erreurs de protocole ; le
  `catch` ne couvre que le passage du jeton aux services. Les routes `app/.well-known/**` (hors `app/api/`) délèguent à Better Auth, comme `app/api/auth`.
- `convention-code-metier.md` : `features/mcp/repositories/read.ts` appelle `auth.api` (lecture du nom public du client OAuth), comme les repositories
  d'`accounts` ; `accounts/` porte `runAsUser`.

## À vérifier (non testé)

- **Le parcours complet avec Claude et ChatGPT** : jamais essayé. Il faut la migration appliquée, un serveur de dev **redémarré** (il garde un
  état périmé après l'installation des paquets) et une **URL publique en HTTPS** (`localhost` n'est pas joignable depuis `claude.ai` ni `chatgpt.com`).
- **CORS** des routes de découverte et du jeton pour les clients qui tournent dans un navigateur (MCP Inspector).
- `/connexion` renvoie un employé déjà connecté vers le tableau de bord (`isAlreadyLogged`) : un parcours OAuth avec `prompt=login` ne doit pas y passer.
- Offres : une source dit que ChatGPT Plus et Pro n'acceptent que des serveurs en lecture seule (v1 : c'est le cas) ; offres de Claude non vérifiées.

## Points ouverts

- Qui peut utiliser le MCP : tout compte avec `client:read` / `transaction:read`, ou une permission dédiée ?
- Journal d'audit des appels de l'assistant (les lectures ne sont pas journalisées aujourd'hui) ; retrait d'un accès (liste et révocation des consentements).
- Accès limités (scopes propres au MCP) ; limitation de débit de la route ; données partagées avec le fournisseur du modèle (noms, téléphones des
  clients ; ni IBAN ni données d'employés en v1).
