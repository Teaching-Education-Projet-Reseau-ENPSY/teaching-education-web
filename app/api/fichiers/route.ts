import { NextRequest, NextResponse } from "next/server";
import { ErreurKernel } from "@/kernel/server/kernelServeur";
import { televerserAuKernel } from "@/kernel/server/televersement";
import { COOKIE_ACCES, COOKIE_TENANT } from "@/session/cookies";

/**
 * Téléversement d'un fichier (BFF) : le navigateur envoie un formulaire multipart (champ `file`),
 * le serveur ajoute le jeton et la clé et le relaie au core FILE. Réponse : { kernelFileId }, à
 * rattacher par notre API (POST /api/plateforme/fichiers ou /fichiers-publics), seule à décider des
 * types et des tailles admis selon l'usage. Commun à tous les modules.
 *
 * Exclue de proxy.ts, qui garderait le corps en mémoire et le couperait à 10 Mo.
 */
/** 500 Mo (plus grand usage admis par l'API), et une marge pour l'enveloppe multipart. */
const TAILLE_MAX = 500 * 1024 * 1024 + 64 * 1024;

const refuser = (status: number, code: string) => NextResponse.json({ status, code }, { status });

export async function POST(requete: NextRequest) {
  // Appel de nos pages seulement : jamais un formulaire envoyé par un autre site.
  const origine = requete.headers.get("sec-fetch-site");
  if (origine && origine !== "same-origin") return refuser(403, "ORIGINE_REFUSEE");
  const jeton = requete.cookies.get(COOKIE_ACCES)?.value;
  if (!jeton) return refuser(401, "NON_AUTHENTIFIE");
  const typeContenu = requete.headers.get("content-type") ?? "";
  if (!typeContenu.startsWith("multipart/form-data;") || !requete.body) return refuser(400, "REQUETE_INVALIDE");
  const taille = Number(requete.headers.get("content-length"));
  if (!(taille > 0)) return refuser(411, "TAILLE_REQUISE");
  if (taille > TAILLE_MAX) return refuser(413, "FICHIER_TROP_GRAND");
  try {
    const kernelFileId = await televerserAuKernel(requete.body, { typeContenu, jeton, tenant: requete.cookies.get(COOKIE_TENANT)?.value, signal: requete.signal });
    return NextResponse.json({ kernelFileId }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    const status = e instanceof ErreurKernel ? e.status : 502;
    return refuser(status === 401 || status === 403 || status === 413 ? status : 502, status === 401 ? "NON_AUTHENTIFIE" : "TELEVERSEMENT_REFUSE");
  }
}
