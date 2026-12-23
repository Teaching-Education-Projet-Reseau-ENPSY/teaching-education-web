"use client";
import { z } from "zod";
import { cheminSortie, motifFermeture } from "@/session/fermeture";
import { lireErreur } from "./erreurs";

/**
 * Appel à NOTRE API depuis un composant client, via le relais /api/te (qui ajoute le jeton et
 * l'institution). Lève ErreurAppelApi : testez `e.code` (codes stables de l'API).
 *
 *   const page = await apiClient("/api/campus/classes", { schema: PageClasses });
 *
 * Compte supprimé ou suspendu (403 COMPTE_SUPPRIME / COMPTE_SUSPENDU) : le navigateur part fermer
 * la session (/api/auth/sortie) ; l'erreur est levée quand même, pour arrêter l'écran en cours.
 */
export async function apiClient<T>(chemin: string, options: {
  schema: z.ZodType<T>;
  methode?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  corps?: unknown;
  signal?: AbortSignal;
}): Promise<T> {
  const reponse = await fetch(`/api/te${chemin}`, {
    method: options.methode ?? "GET",
    headers: options.corps === undefined ? { Accept: "application/json" } : { Accept: "application/json", "Content-Type": "application/json" },
    body: options.corps === undefined ? undefined : JSON.stringify(options.corps),
    signal: options.signal
  });
  if (!reponse.ok) {
    const erreur = await lireErreur(reponse);
    const motif = motifFermeture(erreur);
    if (motif) window.location.assign(cheminSortie(motif));
    throw erreur;
  }
  if (reponse.status === 204) return options.schema.parse(undefined);
  return options.schema.parse(await reponse.json());
}
