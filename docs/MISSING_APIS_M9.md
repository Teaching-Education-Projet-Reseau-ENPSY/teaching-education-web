# Endpoints API manquants pour M9

Ce document recense les endpoints attendus par les écrans M9 (plateforme) mais **absents du contrat
officiel `docs/contrats/plateforme.yaml`**. Il distingue les endpoints qui existent déjà dans
`teaching-education-api` (et doivent être documentés dans une prochaine PR API) de ceux qui sont
genuinement manquants.

---

## Endpoints qui existent dans l'API mais sont absents de `plateforme.yaml`

Les endpoints suivants sont implémentés dans `teaching-education-api` et documentés dans
`docs/plateforme-facades.md`, mais n'ont pas encore de définition dans le contrat YAML. À ajouter
lors de la prochaine révision du contrat avec l'équipe API.

| Méthode | Chemin | Description |
|---------|--------|-------------|
| `GET`   | `/api/plateforme/notifications/preferences` | Liste des préférences de notification de l'utilisateur connecté |
| `PUT`   | `/api/plateforme/notifications/preferences/{modele}` | Activer / désactiver l'e-mail pour un modèle |
| `GET`   | `/api/plateforme/support/demandes` | Liste des demandes d'accès support (admin plateforme) |
| `POST`  | `/api/plateforme/support/{id}/fermeture` | Fermer un accès support |

---

## Endpoint genuinement manquant dans l'API

L'endpoint suivant n'existe pas encore dans `teaching-education-api` et doit être implémenté.

| Méthode | Chemin attendu | Description |
|---------|----------------|-------------|
| `GET`   | `/api/plateforme/notifications/non-lues/count` | Nombre de notifications non lues (`{ "count": 3 }`) |

L'API expose `GET /api/plateforme/notifications` (liste paginée) mais pas un compteur dédié.
L'écran de la cloche appelle actuellement ce compteur manquant via `api-plateforme-client.ts` et
gère silencieusement le 404 éventuel (badge absent jusqu'à ce que l'endpoint soit déployé).

---

## Impact côté UI

- Si les endpoints de préférences renvoient 404, l'écran `/notifications/preferences` affiche
  l'interface avec les valeurs par défaut (email actif).
- Si les endpoints d'accès support renvoient 404, l'écran `/plateforme/support` affiche un
  message vide sans erreur bloquante.
- Le badge de la cloche est absent tant que `GET /api/plateforme/notifications/non-lues/count`
  n'est pas déployé côté API.
