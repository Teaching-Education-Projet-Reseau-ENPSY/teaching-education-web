import { z } from "zod";
import { appelKernelServeur } from "@/kernel/server/kernelServeur";

/** Réponse de POST /api/auth/login (schéma LoginResponse du Kernel), réduite à ce qui nous sert. */
const ReponseConnexion = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresInSeconds: z.number().int().positive().optional(),
  refreshExpiresInSeconds: z.number().int().positive().optional()
});

/** Réponse de POST /api/auth/refresh (schéma RefreshTokenResponse). */
const ReponseRenouvellement = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  accessExpiresInSeconds: z.number().int().positive().optional(),
  refreshExpiresInSeconds: z.number().int().positive().optional()
});

export type Jetons = { acces: string; renouvellement: string; accesExpireDans: number; renouvellementExpireDans: number };

/** Durées par défaut si le Kernel ne les renvoie pas : on se fie alors au claim exp du jeton. */
const ACCES_DEFAUT_S = 15 * 60;
const RENOUVELLEMENT_DEFAUT_S = 7 * 24 * 3600;

export async function connexionKernel(principal: string, motDePasse: string): Promise<Jetons> {
  const r = await appelKernelServeur("/api/auth/login", { corps: { principal, password: motDePasse }, schema: ReponseConnexion });
  return {
    acces: r.accessToken,
    renouvellement: r.refreshToken,
    accesExpireDans: r.expiresInSeconds ?? expirationJeton(r.accessToken) ?? ACCES_DEFAUT_S,
    renouvellementExpireDans: r.refreshExpiresInSeconds ?? RENOUVELLEMENT_DEFAUT_S
  };
}

export async function renouvellementKernel(jetonRenouvellement: string): Promise<Jetons> {
  const r = await appelKernelServeur("/api/auth/refresh", { corps: { refreshToken: jetonRenouvellement }, schema: ReponseRenouvellement });
  return {
    acces: r.accessToken,
    renouvellement: r.refreshToken,
    accesExpireDans: r.accessExpiresInSeconds ?? expirationJeton(r.accessToken) ?? ACCES_DEFAUT_S,
    renouvellementExpireDans: r.refreshExpiresInSeconds ?? RENOUVELLEMENT_DEFAUT_S
  };
}

/** Révoque la session côté Kernel. Un échec n'empêche pas la déconnexion locale. */
export async function deconnexionKernel(jetonAcces: string | undefined, jetonRenouvellement: string): Promise<void> {
  await appelKernelServeur("/api/auth/logout", { corps: { refreshToken: jetonRenouvellement }, jeton: jetonAcces, schema: z.unknown() }).catch(() => undefined);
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
