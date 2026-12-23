import { z } from "zod";
import { appelKernelServeur } from "@/kernel/server/kernelServeur";
import type { SsoTokens } from "@/kernel/server/yowauth-sso";

/*
 * Jetons du Kernel. La connexion se fait par YowAuth (route /auth/callback) ; le serveur Next ne
 * fait plus que renouveler la session et la révoquer. Le web n'envoie jamais de mot de passe.
 */

/** Réponse de POST /api/auth/refresh (schéma RefreshTokenResponse). */
const ReponseRenouvellement = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  accessExpiresInSeconds: z.number().int().positive().optional(),
  refreshExpiresInSeconds: z.number().int().positive().optional()
});

export type Jetons = { acces: string; renouvellement: string | null; accesExpireDans: number; renouvellementExpireDans: number };

/** Durées par défaut si le Kernel ne les renvoie pas : on se fie alors au claim exp du jeton. */
const ACCES_DEFAUT_S = 15 * 60;
/** YowAuth : jeton de renouvellement valable 14 jours (guide SSO). */
const RENOUVELLEMENT_DEFAUT_S = 14 * 24 * 3600;

/** Jetons rendus par YowAuth à l'échange du code (POST /oauth2/token). */
export function jetonsSso(t: SsoTokens): Jetons {
  return {
    acces: t.accessToken,
    renouvellement: t.refreshToken,
    accesExpireDans: t.expiresIn > 0 ? t.expiresIn : expirationJeton(t.accessToken) ?? ACCES_DEFAUT_S,
    renouvellementExpireDans: t.refreshExpiresIn && t.refreshExpiresIn > 0 ? t.refreshExpiresIn : RENOUVELLEMENT_DEFAUT_S
  };
}

export async function renouvellementKernel(jetonRenouvellement: string, tenant?: string): Promise<Jetons> {
  const r = await appelKernelServeur("/api/auth/refresh", { corps: { refreshToken: jetonRenouvellement }, tenant, schema: ReponseRenouvellement });
  return {
    acces: r.accessToken,
    renouvellement: r.refreshToken,
    accesExpireDans: r.accessExpiresInSeconds ?? expirationJeton(r.accessToken) ?? ACCES_DEFAUT_S,
    renouvellementExpireDans: r.refreshExpiresInSeconds ?? RENOUVELLEMENT_DEFAUT_S
  };
}

/** Révoque la session côté Kernel (POST /api/auth/logout). Un échec n'empêche pas la déconnexion locale. */
export async function deconnexionKernel(jetonAcces: string | undefined, jetonRenouvellement: string, tenant?: string): Promise<void> {
  await appelKernelServeur("/api/auth/logout", { corps: { refreshToken: jetonRenouvellement }, jeton: jetonAcces, tenant, schema: z.unknown() }).catch(() => undefined);
}

/**
 * Contenu (non vérifié) d'un jeton : sert uniquement à l'AFFICHAGE (nom) et à savoir quand le
 * renouveler. La vérification de signature est faite par notre API à chaque requête.
 */
export function contenuJeton(jeton: string): Record<string, unknown> | null {
  const partie = jeton.split(".")[1];
  if (!partie) return null;
  try {
    return JSON.parse(Buffer.from(partie, "base64url").toString("utf8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Secondes avant l'expiration du jeton (claim exp), ou null si illisible. */
export function expirationJeton(jeton: string): number | null {
  const exp = contenuJeton(jeton)?.exp;
  return typeof exp === "number" ? Math.floor(exp - Date.now() / 1000) : null;
}
