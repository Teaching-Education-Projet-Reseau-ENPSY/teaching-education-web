"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ajouterMatiere, ajouterUe, changerEtatInscription, creerProgramme, inscrire, nouvelleVersionProgramme, programme, publierProgramme } from "./api-campus";
import { refusDe, type Refus } from "./refus";
import { lireNouveauProgramme, lireNouvelleMatiere, lireNouvelleUe, lireNouvelleVersion, type ErreurMatiere, type ErreurProgramme, type ErreurUe, type EtatInscriptionCible } from "./regles";

/**
 * Actions de l'administrateur sur les programmes (ProgrammeService, InscriptionService). Rien
 * n'est envoyé tant qu'un formulaire est invalide ; les refus métier sont dits en clair.
 */

export type EtatProgramme = { erreurs?: ErreurProgramme[]; refus?: Refus } | undefined;
export type EtatUe = { erreurs?: ErreurUe[]; refus?: Refus; ajoutee?: string } | undefined;
export type EtatMatiere = { erreurs?: ErreurMatiere[]; refus?: Refus; ajoutee?: string } | undefined;
export type EtatInscrire = { erreur?: boolean; refus?: Refus; inscrit?: string } | undefined;
export type EtatSimpleProgramme = { refus?: Refus } | undefined;

const PAGE_LISTE = "/institution/programmes";
const pageProgramme = (programmeId: string) => `${PAGE_LISTE}/${programmeId}`;

/** Création : on ouvre le programme, pour y ajouter aussitôt ses UE. */
export async function creer(_etat: EtatProgramme, f: FormData): Promise<EtatProgramme> {
  const lu = lireNouveauProgramme(f);
  if ("erreurs" in lu) return { erreurs: lu.erreurs };
  let id: string;
  try {
    id = (await creerProgramme(lu.programme)).id;
  } catch (e) {
    return { refus: refusDe(e) };
  }
  revalidatePath(PAGE_LISTE);
  redirect(pageProgramme(id));
}

export async function publier(programmeId: string): Promise<EtatSimpleProgramme> {
  try {
    await publierProgramme(programmeId);
  } catch (e) {
    return { refus: refusDe(e) };
  }
  revalidatePath(PAGE_LISTE);
  revalidatePath(pageProgramme(programmeId));
  return undefined;
}

/**
 * Nouvelle version d'un programme publié : la copie est créée en brouillon, avec ses UE et ses
 * matières, et s'ouvre aussitôt. Le programme d'origine et ses inscriptions ne changent pas.
 */
export async function nouvelleVersion(programmeId: string, _etat: EtatProgramme, f: FormData): Promise<EtatProgramme> {
  let id: string;
  try {
    const lu = lireNouvelleVersion(f, await programme(programmeId));
    if ("erreurs" in lu) return { erreurs: lu.erreurs };
    id = (await nouvelleVersionProgramme(programmeId, lu.corps)).id;
  } catch (e) {
    return { refus: refusDe(e) };
  }
  revalidatePath(PAGE_LISTE);
  redirect(pageProgramme(id));
}

export async function nouvelleUe(programmeId: string, _etat: EtatUe, f: FormData): Promise<EtatUe> {
  const lu = lireNouvelleUe(f);
  if ("erreurs" in lu) return { erreurs: lu.erreurs };
  try {
    await ajouterUe(programmeId, lu.ue);
  } catch (e) {
    return { refus: refusDe(e) };
  }
  revalidatePath(pageProgramme(programmeId));
  return { ajoutee: lu.ue.code };
}

export async function nouvelleMatiere(programmeId: string, ueId: string, _etat: EtatMatiere, f: FormData): Promise<EtatMatiere> {
  const lu = lireNouvelleMatiere(f);
  if ("erreurs" in lu) return { erreurs: lu.erreurs };
  try {
    await ajouterMatiere(ueId, lu.matiere);
  } catch (e) {
    return { refus: refusDe(e) };
  }
  revalidatePath(pageProgramme(programmeId));
  return { ajoutee: lu.matiere.intitule };
}

export async function inscrireEtudiant(programmeId: string, _etat: EtatInscrire, f: FormData): Promise<EtatInscrire> {
  const etudiantId = String(f.get("etudiantId") ?? "").trim();
  if (!etudiantId || etudiantId.length > 64) return { erreur: true };
  try {
    await inscrire({ etudiantId, programmeId });
  } catch (e) {
    return { refus: refusDe(e) };
  }
  revalidatePath(pageProgramme(programmeId));
  return { inscrit: etudiantId };
}

export async function changerEtat(programmeId: string, inscriptionId: string, etat: EtatInscriptionCible): Promise<EtatSimpleProgramme> {
  try {
    await changerEtatInscription(inscriptionId, etat);
  } catch (e) {
    return { refus: refusDe(e) };
  }
  revalidatePath(pageProgramme(programmeId));
  return undefined;
}
