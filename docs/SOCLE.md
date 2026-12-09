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
  …                          les espaces campus et institution arrivent avec la session (M2)
src/
  features/<module>/         VOS écrans et composants propres au module (ex. features/campus/)
  components/ui/             shadcn/ui (Base UI) recolorés par les tokens — ne pas modifier
  components/commun/         Panneau, EnTetePage, EtatVide, Etapes, Montant, Pastille, Etat…
  components/structure/      coques (EnteteMarche, PiedMarche, CoqueCampus), thème, langue
  components/marque/         Logo, Vagues, Surtitre, MotifNdop
  navigation/navigation.ts   liens selon le rôle : ajoutez-y vos écrans
  i18n/fr, i18n/en           textes de l'interface
  session/moi.ts             type de GET /api/moi (rôles par institution)
  kernel/                    clients Kernel et BFF — seulement auth, fichiers, notifications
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
- **Appels réseau** : le métier passe par **notre API** (`teaching-education-api`), jamais par le
  Kernel. Le BFF `/api/kernel/…` n'autorise que `api/auth/`, `api/files/`, `api/notifications/`
  (`KERNEL_ALLOWED_PATH_PREFIXES`).

## Vérifier avant une pull request

```bash
npm run typecheck && npm run lint && npm run build
```
