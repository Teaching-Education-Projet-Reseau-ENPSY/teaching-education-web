"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ajouterMembre, archiverClasse, creerClasse, retirerMembre } from "./api-campus";
import { refusDe as refus, type Refus } from "./refus";
import { lireNouveauMembre, lireNouvelleClasse, type ErreurClasse, type ErreurMembre } from "./regles";

/**
 * Actions de l'administrateur de l'institution sur les classes (contrat campus.yaml,
 * ClasseVirtuelleService). Rien n'est envoyé tant que le formulaire est invalide ; les refus
 * métier de l'API (422, 409) sont dits en clair ; un compte supprimé ou suspendu est redirigé
 * vers la fermeture de session par appelApi (d'où unstable_rethrow en premier).
 */

export type EtatClasse = { erreurs?: ErreurClasse[]; refus?: Refus } | undefined;
export type EtatMembre = { erreurs?: ErreurMembre[]; refus?: Refus; ajoute?: string } | undefined;
export type EtatSimple = { refus?: Refus } | undefined;

const PAGE_LISTE = "/institution/classes";
const pageClasse = (classeId: string) => `${PAGE_LISTE}/${classeId}`;


/** Création : on ouvre la nouvelle classe, pour y affecter aussitôt formateurs et étudiants. */
export async function creer(_etat: EtatClasse, formulaire: FormData): Promise<EtatClasse> {
  const lu = lireNouvelleClasse(formulaire);
  if ("erreurs" in lu) return { erreurs: lu.erreurs };
  let id: string;
  try {
    id = (await creerClasse(lu.classe)).id;
  } catch (e) {
    return { refus: refus(e) };
  }
  revalidatePath(PAGE_LISTE);
  redirect(pageClasse(id));
}

export async function archiver(classeId: string): Promise<EtatSimple> {
  try {
    await archiverClasse(classeId);
  } catch (e) {
    return { refus: refus(e) };
  }
  revalidatePath(PAGE_LISTE);
  revalidatePath(pageClasse(classeId));
  return undefined;
}

export async function ajouter(classeId: string, _etat: EtatMembre, formulaire: FormData): Promise<EtatMembre> {
  const lu = lireNouveauMembre(formulaire);
  if ("erreurs" in lu) return { erreurs: lu.erreurs };
  try {
    await ajouterMembre(classeId, lu.membre);
  } catch (e) {
    return { refus: refus(e) };
  }
  revalidatePath(pageClasse(classeId));
  return { ajoute: lu.membre.utilisateurId };
}

export async function retirer(classeId: string, membreId: string): Promise<EtatSimple> {
  try {
    await retirerMembre(classeId, membreId);
  } catch (e) {
    const r = refus(e);
    if (r !== "introuvable") return { refus: r }; // déjà retiré : le résultat voulu est atteint
  }
  revalidatePath(pageClasse(classeId));
  return undefined;
}
