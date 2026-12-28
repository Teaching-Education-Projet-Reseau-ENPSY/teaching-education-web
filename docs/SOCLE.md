# Socle de l'interface — guide de l'équipe

Responsable : **M2**. Ce socle reprend le système de design de la maquette
(`Maquette-Frontend-T-E`, voir son `DESIGN.md`) : mêmes tokens, mêmes composants. Pour un écran
déjà maquetté, partez du fichier de la maquette et remplacez les données fictives par les appels
à l'API.

Vitrine en développement : `/socle` (composants) et `/socle-campus` (coque du campus).

## Où mettre son code

```text
app/                         pages (App Router)
  (marche)/                  marché public : en-tête marine, pied de page
  (campus)/campus/, (campus)/institution/   espaces privés : session et institution exigées
  connexion/, choix-campus/  connexion (M2)
  api/auth/sso/start/, auth/callback/   départ vers YowAuth et retour (SSO, M2)
src/
  features/<module>/         VOS écrans et composants propres au module (ex. features/campus/)
  components/ui/             shadcn/ui (Base UI) recolorés par les tokens — ne pas modifier
  components/commun/         Panneau, EnTetePage, EtatVide, Etapes, Montant, Pastille, Etat…
  components/structure/      coques (EnteteMarche, PiedMarche, CoqueCampus), thème, langue
  components/marque/         Logo, Vagues, Surtitre, MotifNdop
  navigation/navigation.ts   liens selon le rôle : ajoutez-y vos écrans
  i18n/fr, i18n/en           textes de l'interface
  session/moi.ts             type de GET /api/moi (rôles par institution)
  kernel/server/             appels au Kernel côté serveur (kernelServeur.ts) ; le navigateur n'appelle jamais le Kernel
  theme/globals.css          TOUS les tokens (couleurs, rayons, typo), clair et sombre
```

Toute modification hors de `features/<votre module>/` et de vos pages se propose à M2.

## Règles

- **Couleurs** : jamais d'hexadécimal dans un composant ; utilisez les tokens (`bg-surface`,
  `text-ink-2`, `bg-indigo`, `text-kola`…). Liste dans `theme/globals.css`.
- **États** : `Etat` / `Pastille` affichent toujours une icône et un libellé, jamais la couleur seule.
- **Montants** : toujours `<Montant valeur={…} />` ou `montant()` (`lib/format.ts`), entiers en FCFA.
- **Textes** : aucun texte en dur. Créez `i18n/fr/<module>.ts` (référence) et
  `i18n/en/<module>.ts` (typé `Dictionnaire["<module>"]`), enregistrez-les dans les deux
  `index.ts`. L'anglais manquant fait échouer `npm run typecheck`.
  - composant serveur : `const t = await traductions()` (`@/i18n/serveur`) ;
  - composant client : `const { t } = useTraduction()` (`@/i18n/client`).
- **Accessibilité** : un `h1` par page (`EnTetePage`), libellés sur tous les champs, `aria-label`
  sur les boutons à icône seule, focus visible conservé.
- **Appels réseau** : le navigateur n'appelle **jamais** le Kernel. Le métier, les fichiers et les
  notifications passent par **notre API** (`/api/te/…`, par exemple `/api/te/api/plateforme/…` pour
  la façade de M9), qui vérifie les droits et l'isolation. Les seuls appels directs au Kernel sont
  faits par le serveur Next (échange du code SSO, renouvellement, déconnexion, profil), avec le
  tenant renvoyé par YowAuth (cookie `te_tenant`), ou `KERNEL_TENANT_ID` à défaut.
- **Mots de passe** : le web n'en reçoit et n'en envoie **aucun**. Connexion, création de compte,
  mot de passe oublié, double authentification et vérification de l'e-mail se font sur YowAuth.
  Pour un lien de connexion, utilisez `<a href="/connexion">` ou `/api/auth/sso/start` (une route
  serveur, donc `<a>` et non `<Link>`).

## Session et appels à l'API

Les jetons du Kernel sont dans des cookies **httpOnly** : le JavaScript du navigateur ne les voit
jamais. `proxy.ts` les renouvelle et renvoie vers `/connexion` toute visite de `/campus`,
`/institution` ou `/choix-campus` sans session. L'institution choisie est dans un cookie et part
dans `X-Institution-Id`.

- Composant **serveur** ou Server Action : `appelApi()` (`@/api/serveur`).

  ```ts
  const page = await appelApi("/api/campus/classes", { schema: PageClasses, institution: true });
  ```

- Composant **client** : `apiClient()` (`@/api/client`), qui passe par le relais `/api/te/…`.
- Les deux valident la réponse avec un schéma zod et lèvent `ErreurAppelApi` : testez `e.code`
  (codes stables de l'API, ex. `RESSOURCE_INTROUVABLE`), jamais le message.
- Utilisateur et rôles : `moi()` et `identiteCourante()` (`@/session/serveur`). Dans les pages
  campus, le layout a déjà vérifié la session et l'appartenance à l'institution ; l'API revérifie
  les droits à chaque requête.

Variable d'environnement : `TE_API_URL` (adresse de l'API vue par le serveur Next).

### Connexion par YowAuth (SSO Yowyob)

Yowyob interdit aux fronts de gérer eux-mêmes la connexion (matrice du Kernel 1.1, K01 et K04 ;
guide `https://auth-dev.yowyob.com/docs/sso`). Le parcours est un OAuth 2.0 « code
d'autorisation + PKCE », entièrement côté serveur :

1. `/connexion` affiche « Se connecter avec Yowyob » et « Créer un compte », deux liens vers
   `GET /api/auth/sso/start` (`?prompt=create` pour la création, `?suite=/page` pour revenir).
2. Cette route crée le `state` et le vérificateur PKCE (`src/kernel/server/yowauth-sso.ts`, module
   publié par Yowyob, recopié sans modification), les garde dans le cookie `te_sso` (httpOnly,
   **SameSite=Lax**, 10 min) et redirige vers `{YOWAUTH_URL}/authorize`.
3. YowAuth fait tout le parcours (mot de passe, double authentification, vérification de l'e-mail,
   choix de l'organisation), puis revient sur `GET /auth/callback?code=…&state=…`.
4. `/auth/callback` vérifie le `state`, échange le code (`POST /oauth2/token`, avec la clé du web),
   pose `te_acces`, `te_renouvellement` et `te_tenant`, puis envoie vers la bonne page
   (`destinationApresConnexion`, `features/comptes/regles.ts`) :
   - compte campus d'une institution → son accueil (`te_institution` posé) ; de plusieurs →
     `/choix-campus` ;
   - compte public → `/consentement` si `GET /api/comptes/moi` renvoie `consentementRequis`,
     sinon la page demandée.
5. Déconnexion (`deconnecter`) : `POST /api/auth/logout` au Kernel, cookies effacés, puis
   `{YOWAUTH_URL}/logout?post_logout_redirect_uri=…`, qui ferme aussi la session du portail.

Deux comptes campus avec le même e-mail se distinguent sur le portail, où l'on choisit le compte et
l'organisation. Le renouvellement reste `POST /api/auth/refresh` (proxy.ts).

Variables : `YOWAUTH_URL`, `YOWAUTH_REDIRECT_URI` (déclarée à l'identique au Kernel par M1), et
`KERNEL_CLIENT_ID` / `KERNEL_API_KEY`, qui servent aussi à l'échange du code. Les anciennes
adresses `/inscription`, `/mot-de-passe-oublie`, `/reinitialisation` et `/verification-email`
redirigent vers YowAuth ou `/connexion` (`next.config.ts`).

## Tests

| Commande | Quoi | Où |
|---|---|---|
| `npm test` | Tests unitaires (Vitest) : règles pures, sans navigateur | `tests/unit/` |
| `npm run test:e2e` | Parcours dans un vrai navigateur (Playwright), sur l'application construite | `tests/e2e/` |

Les tests de bout en bout démarrent un **faux Kernel**, une **fausse API** et un **faux portail
YowAuth** (`tests/e2e/faux-services.mjs`). Le faux Kernel refuse tout corps de requête non
conforme au contrat du Kernel (`tests/e2e/contrat-kernel-auth.json`) et signale tout appel à une
route que le SSO interdit au web (login, inscription, mot de passe) : un écart fait échouer le
test. Son `POST /oauth2/token` vérifie le PKCE et n'accepte un code qu'une fois. Le faux portail
affiche un lien par compte de test (`seConnecter(page, "awa@exemple.cm")` dans `tests/e2e/outils.ts`).
Pour mettre le contrat du Kernel à jour : `node tests/e2e/extraire-contrat-kernel.mjs`.

Navigateur : `npx playwright install chromium` une fois, ou le Chrome de la machine avec
`PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`.

Pour une règle testable, placez-la dans un module pur (sans `"use server"` ni appel réseau),
comme `features/comptes/regles.ts` ou `session/renouvellement.ts`.

## Vérifier avant une pull request

```bash
npm run typecheck && npm run lint && npm test && npm run build
npx playwright test        # ce que lance la CI, sur le build ci-dessus (ou npm run test:e2e)
```
