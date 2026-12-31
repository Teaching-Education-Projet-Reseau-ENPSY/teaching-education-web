"use server";
import { redirect, unstable_rethrow } from "next/navigation";
import { comparerEmpreinte } from "./api-verification";
import { codeLisible, empreinteValide, normaliserCode } from "./regles";

export type EtatRecherche = { erreur: "format"; saisi: string } | undefined;
export type ResultatEmpreinte = "concorde" | "differente" | "indisponible";

/** Saisie du code (CU40, étape 1) : ouvre la page du document. Fonctionne aussi sans JavaScript. */
export async function chercherDocument(_etat: EtatRecherche, f: FormData): Promise<EtatRecherche> {
  const saisi = String(f.get("code") ?? "").slice(0, 60);
  const code = normaliserCode(saisi);
  if (!code) return { erreur: "format", saisi };
  redirect(`/verifier/${codeLisible(code)}`);
}

/** Compare l'empreinte calculée dans le navigateur : le fichier du visiteur n'est jamais envoyé. */
export async function comparerFichier(code: string, empreinte: string): Promise<ResultatEmpreinte> {
  const normalise = normaliserCode(code);
  if (!normalise || !empreinteValide(empreinte)) return "indisponible";
  try {
    return (await comparerEmpreinte(normalise, empreinte)).concorde ? "concorde" : "differente";
  } catch (e) {
    unstable_rethrow(e);
    return "indisponible";
  }
}
