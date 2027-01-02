"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as api from "./api-vendeur";
import { CODES_VENDEUR, refusParmi, type RefusVendeur } from "./refus";
import {
  controlerFichier, lireContenu, lireDescriptif, lireDiffusion, lireTitre, lireUnite, modifiable, planOrdonne, trouverUnite, typeMime,
  type ErreurContenu, type ErreurDescriptif, type ErreurFichier, type ErreurUnite
} from "./regles";

/**
 * Actions de l'auteur d'un cours public (CU36). Rien n'est envoyé tant qu'un formulaire est
 * invalide ; un refus de l'API est dit en clair et la page montre toujours l'état réel du cours.
 */
export type EtatSimple = { refus: RefusVendeur } | undefined;
export type EtatDescriptif = { erreurs?: ErreurDescriptif[]; refus?: RefusVendeur; enregistre?: true } | undefined;
export type EtatTitre = { erreur?: true; refus?: RefusVendeur; enregistre?: string } | undefined;
export type EtatUnite = { erreurs?: ErreurUnite[]; refus?: RefusVendeur; enregistre?: true } | undefined;
export type EtatContenu = { erreur?: ErreurContenu; refus?: RefusVendeur; enregistre?: true } | undefined;

const LISTE = "/vendeur/cours";
const pageCours = (coursId: string) => `${LISTE}/${encodeURIComponent(coursId)}`;
const pageUnite = (coursId: string, uniteId: string) => `${pageCours(coursId)}/unites/${encodeURIComponent(uniteId)}`;

/** Fait l'appel, puis rafraîchit le cours et ses unités ; un refus rafraîchit aussi (le cours a pu changer ailleurs). */
async function tenter(coursId: string, appel: () => Promise<unknown>): Promise<{ refus: RefusVendeur } | null> {
  let refus: RefusVendeur | null = null;
  try {
    await appel();
  } catch (e) {
    refus = refusParmi(e, CODES_VENDEUR);
  }
  revalidatePath(LISTE);
  revalidatePath(pageCours(coursId), "layout");
  return refus ? { refus } : null;
}
const simple = async (coursId: string, appel: () => Promise<unknown>): Promise<EtatSimple> => (await tenter(coursId, appel)) ?? undefined;

// ------------------------------------------------------------------ cours

/** Création : le cours s'ouvre aussitôt, pour construire son plan. */
export async function creer(_etat: EtatDescriptif, f: FormData): Promise<EtatDescriptif> {
  const lu = lireDescriptif(f);
  if ("erreurs" in lu) return { erreurs: lu.erreurs };
  let id: string;
  try {
    id = (await api.creerCours({ ...lu.descriptif, diffusion: lireDiffusion(f) ?? "PUBLIC_GRATUIT" })).id;
  } catch (e) {
    return { refus: refusParmi(e, CODES_VENDEUR) };
  }
  revalidatePath(LISTE);
  redirect(pageCours(id));
}

export async function decrire(coursId: string, _etat: EtatDescriptif, f: FormData): Promise<EtatDescriptif> {
  const lu = lireDescriptif(f);
  if ("erreurs" in lu) return { erreurs: lu.erreurs };
  return (await tenter(coursId, () => api.modifierDescriptif(coursId, lu.descriptif))) ?? { enregistre: true };
}

export async function choisirDiffusion(coursId: string, _etat: EtatSimple, f: FormData): Promise<EtatSimple> {
  const diffusion = lireDiffusion(f);
  if (!diffusion) return { refus: "invalide" };
  return simple(coursId, () => api.changerDiffusion(coursId, diffusion));
}

export async function soumettre(coursId: string): Promise<EtatSimple> {
  return simple(coursId, () => api.soumettreCours(coursId));
}

export async function creerVersion(coursId: string): Promise<EtatSimple> {
  return simple(coursId, () => api.nouvelleVersionCours(coursId));
}

// ------------------------------------------------------------------ sections

export async function nouvelleSection(coursId: string, _etat: EtatTitre, f: FormData): Promise<EtatTitre> {
  const titre = lireTitre(f);
  if (!titre) return { erreur: true };
  return (await tenter(coursId, () => api.ajouterSection(coursId, titre))) ?? { enregistre: titre };
}

export async function changerTitreSection(coursId: string, sectionId: string, _etat: EtatTitre, f: FormData): Promise<EtatTitre> {
  const titre = lireTitre(f);
  if (!titre) return { erreur: true };
  return (await tenter(coursId, () => api.renommerSection(coursId, sectionId, titre))) ?? { enregistre: titre };
}

export async function placerSection(coursId: string, sectionId: string, position: number): Promise<EtatSimple> {
  return simple(coursId, () => api.deplacerSection(coursId, sectionId, position));
}

export async function effacerSection(coursId: string, sectionId: string): Promise<EtatSimple> {
  return simple(coursId, () => api.supprimerSection(coursId, sectionId));
}

// ------------------------------------------------------------------ unités

/** Ajout : la page de l'unité s'ouvre, pour déposer son contenu. */
export async function nouvelleUnite(coursId: string, sectionId: string, _etat: EtatUnite, f: FormData): Promise<EtatUnite> {
  const lu = lireUnite(f);
  if ("erreurs" in lu) return { erreurs: lu.erreurs };
  let uniteId: string | undefined;
  const refus = await tenter(coursId, async () => {
    const cours = await api.ajouterUnite(coursId, sectionId, lu.unite);
    uniteId = planOrdonne(cours.version).find(s => s.id === sectionId)?.unites.at(-1)?.id; // ajoutée à la fin
  });
  if (refus) return refus;
  redirect(uniteId ? pageUnite(coursId, uniteId) : pageCours(coursId));
}

export async function decrireUnite(coursId: string, uniteId: string, _etat: EtatUnite, f: FormData): Promise<EtatUnite> {
  const lu = lireUnite(f);
  if ("erreurs" in lu) return { erreurs: lu.erreurs };
  return (await tenter(coursId, () => api.modifierUnite(coursId, uniteId, lu.unite))) ?? { enregistre: true };
}

export async function placerUnite(coursId: string, uniteId: string, sectionId: string, position: number): Promise<EtatSimple> {
  return simple(coursId, () => api.deplacerUnite(coursId, uniteId, { sectionId, position }));
}

export async function effacerUnite(coursId: string, uniteId: string): Promise<EtatSimple> {
  const refus = await tenter(coursId, () => api.supprimerUnite(coursId, uniteId));
  if (refus) return refus;
  redirect(pageCours(coursId));
}

// ------------------------------------------------------------------ contenus

/** Texte, quiz ou lien. Le type vient de l'API, jamais du formulaire. */
export async function enregistrerContenu(coursId: string, uniteId: string, _etat: EtatContenu, f: FormData): Promise<EtatContenu> {
  try {
    const unite = trouverUnite(await api.lireCours(coursId), uniteId)?.unite;
    if (!unite) return { refus: "introuvable" };
    const lu = lireContenu(unite.type, f);
    if ("erreur" in lu) return { erreur: lu.erreur };
    return (await tenter(coursId, () => api.deposerContenu(coursId, uniteId, lu.contenu))) ?? { enregistre: true };
  } catch (e) {
    return { refus: refusParmi(e, CODES_VENDEUR) };
  }
}

export async function effacerContenu(coursId: string, uniteId: string): Promise<EtatSimple> {
  return simple(coursId, () => api.retirerContenu(coursId, uniteId));
}

/**
 * Avant un téléversement : l'unité attend bien ce fichier. Évite d'envoyer 500 Mo pour rien, et
 * renouvelle la session au besoin (la route /api/fichiers ne passe pas par proxy.ts).
 */
export async function preparerDepot(coursId: string, uniteId: string, fichier: { type: string; size: number }): Promise<{ erreur?: ErreurFichier; refus?: RefusVendeur } | null> {
  try {
    const cours = await api.lireCours(coursId);
    const unite = trouverUnite(cours, uniteId)?.unite;
    if (!unite) return { refus: "introuvable" };
    if (!modifiable(cours.version.etat)) return { refus: "VERSION_NON_MODIFIABLE" };
    const erreur = controlerFichier(unite.type, fichier);
    return erreur ? { erreur } : null;
  } catch (e) {
    return { refus: refusParmi(e, CODES_VENDEUR) };
  }
}

/** Après le téléversement : rattachement chez M9, puis dépôt dans l'unité. */
export async function deposerFichier(coursId: string, uniteId: string, fichier: { kernelFileId: string; nom: string; type: string; taille: number }): Promise<EtatSimple> {
  return simple(coursId, async () => {
    const { id } = await api.rattacherFichier({
      kernelFileId: fichier.kernelFileId, nom: fichier.nom.slice(-255), typeMime: typeMime(fichier.type), tailleOctets: fichier.taille
    });
    await api.deposerContenu(coursId, uniteId, { fichierId: id });
  });
}
