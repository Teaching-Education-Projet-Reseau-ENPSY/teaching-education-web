import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { appelApi } from "@/api/serveur";
import { COOKIE_ACCES, COOKIE_INSTITUTION } from "./cookies";
import { contenuJeton } from "./jetons";
import { Moi, type RoleCampus } from "./moi";

/** Ce que l'interface affiche de l'utilisateur connecté (lu dans le jeton, sans appel réseau). */
export type Identite = { nom: string; email: string | null; initiales: string };

export async function identiteCourante(): Promise<Identite | null> {
  const jeton = (await cookies()).get(COOKIE_ACCES)?.value;
  const c = jeton ? contenuJeton(jeton) : null;
  if (!c) return null;
  const email = typeof c.email === "string" ? c.email : null;
  const nom = [c.preferredUsername, c.name, c.username, email, c.sub].find((v): v is string => typeof v === "string" && v.length > 0) ?? "";
  return { nom, email, initiales: initiales(nom) };
}

export function initiales(nom: string) {
  const mots = nom.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return (mots.length > 1 ? mots[0][0] + mots[1][0] : (mots[0] ?? "?").slice(0, 2)).toUpperCase();
}

/** Utilisateur connecté selon notre API (GET /api/moi) : rôles par institution. */
export async function moi(jeton?: string): Promise<Moi> {
  return appelApi("/api/moi", { schema: Moi, jeton });
}

/** Page réservée : renvoie vers la connexion (puis ici) si personne n'est connecté. */
export async function exigerConnexion(suite: string): Promise<Identite> {
  const identite = await identiteCourante();
  if (!identite) redirect(`/connexion?suite=${encodeURIComponent(suite)}`);
  return identite;
}

export async function institutionChoisie(): Promise<string | null> {
  return (await cookies()).get(COOKIE_INSTITUTION)?.value ?? null;
}

/**
 * Rôles de l'utilisateur dans l'institution choisie (GET /api/moi, une fois par requête). Pour
 * réserver un écran à un rôle : l'API refuse de toute façon l'opération, mais certaines lectures
 * (classe, membres) sont ouvertes aux membres, et l'écran ne doit pas proposer ce qui échouera.
 */
export const rolesCourants = cache(async (): Promise<readonly RoleCampus[]> => {
  const institution = await institutionChoisie();
  if (!institution) return [];
  return (await moi()).institutions.find(i => i.institutionId === institution)?.roles ?? [];
});
