import type { Cours, EtatVersion, TypeUnite, Version } from "./api-vendeur";

/**
 * Règles pures de l'espace vendeur (contrat catalogue.yaml, M6). Elles évitent d'envoyer ce que
 * l'API refuserait et disent quoi corriger ; l'API revérifie tout.
 */
export const TITRE_MAX = 200;
export const DESCRIPTION_MAX = 4000;
export const CATEGORIE_MAX = 60;
export const TEXTE_MAX = 50_000;
export const URL_MAX = 2048;
export const ELEMENTS_MAX = 100_000;

export const TYPES_UNITE = ["VIDEO", "AUDIO", "DOCUMENT", "TEXTE", "LIEN", "QUIZ"] as const satisfies readonly TypeUnite[];
export const ETATS_VERSION = ["BROUILLON", "EN_REVUE", "PUBLIE", "REFUSE", "RETIRE"] as const satisfies readonly EtatVersion[];
const NIVEAUX = ["DEBUTANT", "INTERMEDIAIRE", "AVANCE"] as const;
const DIFFUSIONS = ["PUBLIC_GRATUIT", "PUBLIC_PAYANT"] as const;

const texte = (f: FormData, nom: string) => String(f.get(nom) ?? "").trim();
const parmi = <T extends string>(v: string, liste: readonly T[]): T | undefined => liste.find(x => x === v);

/** Seuls un brouillon et une version refusée se modifient ; une version en revue ou publiée est figée. */
export const modifiable = (etat: EtatVersion) => etat === "BROUILLON" || etat === "REFUSE";
/** Un cours publié, ou retiré pour être corrigé, évolue par une nouvelle version. */
export const peutEvoluer = (etat: EtatVersion) => etat === "PUBLIE" || etat === "RETIRE";
/** Gratuit ou payant : choisi avant la première soumission acceptée (DIFFUSION_FIGEE). */
export const diffusionModifiable = (v: Pick<Version, "numero" | "etat">) => v.numero === 1 && modifiable(v.etat);

// ------------------------------------------------------------------ descriptif

export type Descriptif = { titre: string; description?: string; langue: string; categorie?: string; niveau?: (typeof NIVEAUX)[number] };
export type ErreurDescriptif = "titre" | "description" | "langue" | "categorie";

/** Titre seul exigé : catégorie et niveau peuvent attendre la soumission. */
export function lireDescriptif(f: FormData): { descriptif: Descriptif } | { erreurs: ErreurDescriptif[] } {
  const titre = texte(f, "titre");
  const description = texte(f, "description");
  const langue = texte(f, "langue") || "fr";
  const categorie = texte(f, "categorie").replace(/\s+/g, " ");
  const niveau = parmi(texte(f, "niveau"), NIVEAUX);
  const erreurs: ErreurDescriptif[] = [];
  if (!titre || titre.length > TITRE_MAX) erreurs.push("titre");
  if (description.length > DESCRIPTION_MAX) erreurs.push("description");
  if (!/^[a-z]{2}$/.test(langue)) erreurs.push("langue");
  if (categorie.length > CATEGORIE_MAX) erreurs.push("categorie");
  if (erreurs.length > 0) return { erreurs };
  return { descriptif: { titre, langue, ...(description ? { description } : {}), ...(categorie ? { categorie } : {}), ...(niveau ? { niveau } : {}) } };
}

export const lireDiffusion = (f: FormData) => parmi(texte(f, "diffusion"), DIFFUSIONS);

export function lireTitre(f: FormData): string | null {
  const titre = texte(f, "titre");
  return titre && titre.length <= TITRE_MAX ? titre : null;
}

// ------------------------------------------------------------------ unités

export const estFichier = (type: TypeUnite) => type === "VIDEO" || type === "AUDIO" || type === "DOCUMENT";

export type DescriptionUnite = { titre: string; type: TypeUnite; obligatoire: boolean; telechargeable: boolean; apercu: boolean; nombreElements?: number };
export type ErreurUnite = "titre" | "type" | "nombreElements" | "apercuQuiz";

/** Téléchargement : unités fichier seulement. Aperçu : jamais pour un quiz (ses réponses seraient exposées). */
export function lireUnite(f: FormData): { unite: DescriptionUnite } | { erreurs: ErreurUnite[] } {
  const titre = texte(f, "titre");
  const type = parmi(texte(f, "type"), TYPES_UNITE);
  const nombre = texte(f, "nombreElements");
  const nombreElements = nombre ? Number(nombre) : undefined;
  const apercu = f.get("apercu") === "on";
  const erreurs: ErreurUnite[] = [];
  if (!titre || titre.length > TITRE_MAX) erreurs.push("titre");
  if (!type) erreurs.push("type");
  if (nombreElements !== undefined && (!Number.isInteger(nombreElements) || nombreElements < 1 || nombreElements > ELEMENTS_MAX)) erreurs.push("nombreElements");
  if (apercu && type === "QUIZ") erreurs.push("apercuQuiz");
  if (erreurs.length > 0 || !type) return { erreurs };
  return {
    unite: {
      titre, type, apercu, obligatoire: f.get("obligatoire") === "on",
      telechargeable: f.get("telechargeable") === "on" && estFichier(type),
      ...(nombreElements !== undefined ? { nombreElements } : {})
    }
  };
}

/** Options sans effet pour un type : téléchargement hors fichier, aperçu d'un quiz. */
export const droitPossible = (droit: "obligatoire" | "telechargeable" | "apercu", type: TypeUnite) =>
  droit === "telechargeable" ? estFichier(type) : droit === "apercu" ? type !== "QUIZ" : true;

/** La saisie diffère-t-elle de ce qui est enregistré, une fois normalisée comme à l'envoi (lireUnite) ? */
export function uniteChangee(enregistree: Omit<DescriptionUnite, "nombreElements">, saisie: Omit<DescriptionUnite, "nombreElements">) {
  return saisie.titre.trim() !== enregistree.titre || saisie.type !== enregistree.type || saisie.obligatoire !== enregistree.obligatoire
    || saisie.apercu !== enregistree.apercu || (saisie.telechargeable && estFichier(saisie.type)) !== enregistree.telechargeable;
}

// ------------------------------------------------------------------ contenus

/** Usage CONTENU de la façade fichiers (M9, UsageFichier) : 500 Mo, types admis selon l'unité. */
export const TAILLE_FICHIER_MAX = 500 * 1024 * 1024;
export const TYPES_FICHIER: Record<"VIDEO" | "AUDIO" | "DOCUMENT", readonly string[]> = {
  VIDEO: ["video/mp4"],
  AUDIO: ["audio/mpeg", "audio/mp4"],
  DOCUMENT: ["application/pdf", "image/jpeg", "image/png"]
};

export type ErreurFichier = "type" | "taille" | "vide";
export function controlerFichier(type: TypeUnite, fichier: { type: string; size: number }): ErreurFichier | null {
  if (type !== "VIDEO" && type !== "AUDIO" && type !== "DOCUMENT") return "type";
  // Certains navigateurs nomment autrement un .m4a.
  const mime = typeMime(fichier.type);
  if (!TYPES_FICHIER[type].includes(mime)) return "type";
  if (fichier.size <= 0) return "vide";
  return fichier.size > TAILLE_FICHIER_MAX ? "taille" : null;
}
export const typeMime = (type: string) => (type.toLowerCase() === "audio/x-m4a" ? "audio/mp4" : type.toLowerCase());

/** Adresse http(s) avec un hôte : jamais javascript: ni data:, comme Contenu.verifierLien (API). */
export function lienValide(url: string): boolean {
  if (!url || url.length > URL_MAX) return false;
  try {
    const u = new URL(url);
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname !== "";
  } catch {
    return false;
  }
}

export type ErreurContenu = "texte" | "url";
export function lireContenu(type: TypeUnite, f: FormData): { contenu: { texte: string } | { url: string } } | { erreur: ErreurContenu } {
  if (type === "LIEN") {
    const url = texte(f, "url");
    return lienValide(url) ? { contenu: { url } } : { erreur: "url" };
  }
  const t = texte(f, "texte");
  return t && t.length <= TEXTE_MAX ? { contenu: { texte: t } } : { erreur: "texte" };
}

// ------------------------------------------------------------------ soumission

export type Manque =
  | { type: "section" } | { type: "categorie" } | { type: "niveau" }
  | { type: "sectionVide"; titre: string } | { type: "contenu"; titre: string; uniteId: string };

/** Ce qui empêche la soumission (VersionCours.soumettre, cours public) : vide si le cours est complet. */
export function elementsManquants(v: Pick<Version, "sections" | "categorie" | "niveau">): Manque[] {
  const manques: Manque[] = [];
  if (!v.categorie) manques.push({ type: "categorie" });
  if (!v.niveau) manques.push({ type: "niveau" });
  if (v.sections.length === 0) manques.push({ type: "section" });
  for (const s of v.sections) {
    if (s.unites.length === 0) manques.push({ type: "sectionVide", titre: s.titre });
    for (const u of s.unites) if (!u.contenu) manques.push({ type: "contenu", titre: u.titre, uniteId: u.id });
  }
  return manques;
}

/** Sections et unités dans l'ordre du plan. */
export function planOrdonne(v: Pick<Version, "sections">) {
  return [...v.sections].sort((a, b) => a.ordre - b.ordre).map(s => ({ ...s, unites: [...s.unites].sort((a, b) => a.ordre - b.ordre) }));
}

export function trouverUnite(cours: Cours, uniteId: string) {
  for (const section of planOrdonne(cours.version)) {
    const unite = section.unites.find(u => u.id === uniteId);
    if (unite) return { section, unite };
  }
  return null;
}

// ------------------------------------------------------------------ liste

export type FiltreCours = { etat?: (typeof ETATS_VERSION)[number]; page: number };
const premier = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function lireFiltreCours(p: Record<string, string | string[] | undefined>): FiltreCours {
  const etat = parmi(premier(p.etat), ETATS_VERSION);
  return { ...(etat ? { etat } : {}), page: lirePage(p.page) };
}

/** Page affichée à partir de 1 dans l'adresse, à partir de 0 pour l'API. */
export function lirePage(v: string | string[] | undefined): number {
  const page = Number.parseInt(premier(v), 10);
  return Number.isInteger(page) && page >= 1 && page <= 10_000 ? page - 1 : 0;
}

/** Adresse d'une liste, sans les paramètres vides ; la première page n'est pas écrite. */
export function adresseListe(chemin: string, parametres: Record<string, string | undefined>, page = 0) {
  const p = new URLSearchParams();
  for (const [cle, v] of Object.entries(parametres)) if (v) p.set(cle, v);
  if (page > 0) p.set("page", String(page + 1));
  const suite = p.toString();
  return suite ? `${chemin}?${suite}` : chemin;
}
