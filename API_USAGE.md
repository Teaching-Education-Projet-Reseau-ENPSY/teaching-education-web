# API Usage — teaching-education-web

Ce projet a été généré comme consommateur du Kernel Yowyob.

## Configuration requise

| Variable | Rôle |
| --- | --- |
| KERNEL_BASE_URL / NEXT_PUBLIC_API_URL / EXPO_PUBLIC_API_URL | URL publique du Kernel ou du backend proxy. |
| KERNEL_CLIENT_ID / NEXT_PUBLIC_KERNEL_CLIENT_ID / EXPO_PUBLIC_KERNEL_CLIENT_ID | Identifiant ClientApplication. |
| KERNEL_API_KEY | Secret serveur uniquement. Ne jamais exposer côté navigateur ou mobile. |
| KERNEL_TENANT_ID / NEXT_PUBLIC_KERNEL_TENANT_ID / EXPO_PUBLIC_KERNEL_TENANT_ID | Tenant cible. |

## Services consommés

| Service | Chemin conventionnel | Rôle |
| --- | --- | --- |
| auth | /api/auth | Authentification, tokens et sessions. |
| file | /api/files | Fichiers, stockage et métadonnées. |
| notification | /api/notifications | Notifications email, SMS, push et événements. |

## Endpoints de départ par service

### AUTH — Auth
- `POST /api/auth/sign-up`
- `POST /api/auth/discover-contexts`
- `POST /api/auth/login`
- `POST /api/auth/refresh-token`

### FILE — File
- `POST /api/files`
- `GET /api/files/{id}`
- `POST /api/files/{id}/links`

### NOTIFICATION — Notification
- `GET /api/notifications`
- `POST /api/notifications`
- `PATCH /api/notifications/{id}/read`

## Fichiers générés

> Teaching/Education : le relais `/api/kernel` et les clients navigateur générés ci-dessous ont été
> retirés (revue de M1). Le Kernel n'est appelé que côté serveur (`src/kernel/server/kernelServeur.ts`).

- `src/kernel/generated/authClient.ts`
- `src/kernel/generated/fileClient.ts`
- `src/kernel/generated/notificationClient.ts`
- `src/kernel/generated/index.ts`

## Règle importante

Les chemins ci-dessus sont les conventions de départ. Si un module Kernel expose un préfixe différent, modifier le client généré correspondant sans changer la structure du projet.
