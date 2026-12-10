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
  faits par le serveur Next (connexion, profil), avec `KERNEL_TENANT_ID` comme seul tenant.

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

Connexion campus : code d'institution, identifiant et mot de passe. Le Kernel distingue deux comptes
campus qui ont le même e-mail : `POST /api/auth/discover-contexts` renvoie un contexte par compte
(avec ses organisations), puis `POST /api/auth/select-context` ouvre la session sur celui dont
l'organisation a le code saisi (`organizationCode`).

Consentement (contrat `comptes.yaml`) : à la connexion d'un compte public, `GET /api/comptes/moi` ;
si `consentementRequis`, l'accord donné à l'inscription (cookie daté) est enregistré par
`POST /api/comptes/moi/consentements`, sinon l'utilisateur passe par `/consentement`.

## Tests

| Commande | Quoi | Où |
|---|---|---|
| `npm test` | Tests unitaires (Vitest) : règles pures, sans navigateur | `tests/unit/` |
| `npm run test:e2e` | Parcours dans un vrai navigateur (Playwright), sur l'application construite | `tests/e2e/` |

Les tests de bout en bout démarrent un **faux Kernel** et une **fausse API**
(`tests/e2e/faux-services.mjs`). Le faux Kernel refuse tout corps de requête non conforme au
contrat du Kernel (`tests/e2e/contrat-kernel-auth.json`) : un écart fait échouer le test. Pour
mettre ce contrat à jour : `node tests/e2e/extraire-contrat-kernel.mjs`.

Navigateur : `npx playwright install chromium` une fois, ou le Chrome de la machine avec
`PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`.

Pour une règle testable, placez-la dans un module pur (sans `"use server"` ni appel réseau),
comme `features/comptes/regles.ts` ou `session/renouvellement.ts`.

## Vérifier avant une pull request

```bash
npm run typecheck && npm run lint && npm test && npm run build
npx playwright test        # ce que lance la CI, sur le build ci-dessus (ou npm run test:e2e)
```
