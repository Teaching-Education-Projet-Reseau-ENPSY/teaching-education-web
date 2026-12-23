# teaching-education-web

Frontend Next.js généré par Yowyob Initializr.

## Stack

- Next.js App Router
- TypeScript
- Yowyob Kernel client
- Docker-ready

## Démarrer

```bash
cp .env.example .env.local
npm install
npm run dev
```

## Kernel

Services consommés : `auth,file,notification`. Connexion par YowAuth (SSO Yowyob) : voir `docs/SOCLE.md`, variables `YOWAUTH_URL` et `YOWAUTH_REDIRECT_URI`.

Ne jamais exposer une API key Kernel serveur dans le navigateur. Les variables `NEXT_PUBLIC_*` sont publiques.

## Production Yowyob

`docker-compose.prod.yml` déploie uniquement le frontend sur le réseau Traefik externe `yowyob`.
Le `.env` réel est installé sur le serveur par Ansible avec le mode `0600` et n'est jamais commité.
La clé Kernel reste côté serveur dans le BFF ; elle ne doit jamais porter le préfixe `NEXT_PUBLIC_`.
