import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { urlApi } from "./config";
import { lireErreur } from "./erreurs";
import { COOKIE_ACCES, COOKIE_INSTITUTION } from "@/session/cookies";
import { cheminFermeture, motifFermeture } from "@/session/fermeture";

/**
 * Appel à NOTRE API depuis un composant serveur ou une Server Action.
 * Ajoute le jeton de l'utilisateur (cookie) et, pour les routes campus, X-Institution-Id.
 *
 *   const classes = await appelApi("/api/campus/classes", { schema: PageClasses, institution: true });
 *
 * Compte supprimé ou suspendu (403 COMPTE_SUPPRIME / COMPTE_SUSPENDU) : la session du cookie est
 * fermée, par une redirection vers /fermeture (puis /api/auth/sortie). Dans un `catch`, appelez
 * `unstable_rethrow(e)` (next/navigation) en premier pour ne pas avaler cette redirection.
 */
export async function appelApi<T>(chemin: string, options: {
  schema: z.ZodType<T>;
  methode?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  corps?: unknown;
  /** Route d'un campus : envoie l'institution choisie (X-Institution-Id). */
  institution?: boolean;
  /**
   * Jeton explicite (juste après la connexion, avant que le cookie existe). Aucune session n'est
   * alors ouverte : un refus COMPTE_SUPPRIME / COMPTE_SUSPENDU est levé tel quel, à l'appelant de le traiter.
   */
  jeton?: string;
  /**
   * Route publique (/api/public/…) : ni jeton ni institution. Le catalogue est le même pour un
   * visiteur et pour un compte connecté, et un refus n'y ferme jamais la session.
   */
  anonyme?: boolean;
}): Promise<T> {
  const magasin = await cookies();
  const jeton = options.anonyme ? undefined : options.jeton ?? magasin.get(COOKIE_ACCES)?.value;
  const entetes = new Headers({ Accept: "application/json" });
  if (jeton) entetes.set("Authorization", `Bearer ${jeton}`);
  if (options.institution && !options.anonyme) {
    const institution = magasin.get(COOKIE_INSTITUTION)?.value;
    if (institution) entetes.set("X-Institution-Id", institution);
  }
  if (options.corps !== undefined) entetes.set("Content-Type", "application/json");

  const reponse = await fetch(`${urlApi()}${chemin}`, {
    method: options.methode ?? "GET",
    headers: entetes,
    body: options.corps === undefined ? undefined : JSON.stringify(options.corps),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000)
  });
  if (!reponse.ok) {
    const erreur = await lireErreur(reponse);
    const motif = options.jeton === undefined && !options.anonyme ? motifFermeture(erreur) : null;
    if (motif) redirect(cheminFermeture(motif));
    throw erreur;
  }
  if (reponse.status === 204) return options.schema.parse(undefined);
  return options.schema.parse(await reponse.json());
}
