import { redirect, unstable_rethrow } from "next/navigation";
import { urlApi } from "@/api/config";
import { ErreurAppelApi } from "@/api/erreurs";
import { lienExport } from "@/features/comptes/api-comptes";
import { identifiantExportValide, lienTelechargementSur, refusExport, type RefusExport } from "@/features/comptes/regles";

/**
 * Téléchargement de l'archive d'export (CU02). Le serveur demande à l'API un lien signé (15 min),
 * puis relaie l'archive au navigateur : le lien, qui vaut autorisation, ne quitte jamais le serveur,
 * et l'adresse de l'API n'a pas à être joignable depuis le navigateur. Tout refus ramène au profil
 * avec un message (/compte?export=…).
 */
type Contexte = { params: Promise<{ exportId: string }> };

const NOM_FICHIER = "mes-donnees-teaching-education.zip";
const DELAI_REPONSE_MS = 30_000;
const retour = (refus: RefusExport): never => redirect(`/compte?export=${refus}#mes-donnees`);

export async function GET(_requete: Request, { params }: Contexte) {
  const { exportId } = await params;
  if (!identifiantExportValide(exportId)) retour("introuvable");

  let url: URL | null;
  try {
    const lien = (await lienExport(exportId)).url;
    url = lienTelechargementSur(lien, urlApi());
    if (!url) console.warn("Lien d'archive refusé : il ne pointe pas vers l'origine de TE_API_URL.");
  } catch (e) {
    // Compte supprimé ou suspendu : appelApi redirige vers la fermeture de session.
    unstable_rethrow(e);
    if (e instanceof ErreurAppelApi && e.status === 401) redirect("/connexion?suite=/compte");
    return retour(e instanceof ErreurAppelApi ? refusExport(e.code, e.status) : "indisponible");
  }
  if (!url) return retour("indisponible");

  // Le délai ne borne que l'attente de la réponse : une grosse archive sur une connexion lente
  // doit pouvoir se télécharger jusqu'au bout.
  const attente = new AbortController();
  const minuterie = setTimeout(() => attente.abort(), DELAI_REPONSE_MS);
  let archive: Response;
  try {
    archive = await fetch(url, { cache: "no-store", redirect: "error", signal: attente.signal });
  } catch {
    return retour("indisponible");
  } finally {
    clearTimeout(minuterie);
  }
  if (archive.status === 404) return retour("expire");
  if (!archive.ok || !archive.body) return retour("indisponible");
  // Content-Length n'est pas relayé : Next 16 le retire de toute réponse de route
  // (FORBIDDEN_HEADERS de next/dist/server/send-response.js) et répond en « chunked ».
  return new Response(archive.body, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${NOM_FICHIER}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}
