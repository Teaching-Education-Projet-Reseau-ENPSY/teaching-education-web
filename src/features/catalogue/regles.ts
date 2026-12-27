/**
 * Recherche du catalogue public (CU26) portée par l'adresse : /catalogue?q=…&categorie=…&page=2.
 * Les paramètres sont relus et bornés comme le contrat catalogue.yaml : une valeur hors contrat est
 * ignorée plutôt que d'envoyer une requête que l'API refuserait (400).
 */

export const NIVEAUX = ["DEBUTANT", "INTERMEDIAIRE", "AVANCE"] as const;
export const DIFFUSIONS = ["PUBLIC_GRATUIT", "PUBLIC_PAYANT"] as const;
export const LANGUES = ["fr", "en"] as const;

export type Recherche = {
  q?: string;
  categorie?: string;
  niveau?: (typeof NIVEAUX)[number];
  langue?: string;
  diffusion?: (typeof DIFFUSIONS)[number];
  /** Page de l'API, à partir de 0 (affichée à partir de 1). */
  page: number;
};

type Parametres = Record<string, string | string[] | undefined>;

const premier = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
const parmi = <T extends string>(v: string, liste: readonly T[]): T | undefined => (liste as readonly string[]).includes(v) ? v as T : undefined;

export function lireRecherche(p: Parametres): Recherche {
  const q = premier(p.q).slice(0, 200);
  const categorie = premier(p.categorie).slice(0, 60);
  const langue = premier(p.langue).toLowerCase();
  const page = Number.parseInt(premier(p.page), 10);
  return {
    ...(q ? { q } : {}),
    ...(categorie ? { categorie } : {}),
    ...(parmi(premier(p.niveau), NIVEAUX) ? { niveau: parmi(premier(p.niveau), NIVEAUX) } : {}),
    ...(/^[a-z]{2}$/.test(langue) ? { langue } : {}),
    ...(parmi(premier(p.diffusion), DIFFUSIONS) ? { diffusion: parmi(premier(p.diffusion), DIFFUSIONS) } : {}),
    // Affichée à partir de 1 dans l'adresse.
    page: Number.isInteger(page) && page >= 1 && page <= 10_000 ? page - 1 : 0
  };
}

/** Adresse d'une recherche ; changer un filtre ramène à la première page. */
export function adresseRecherche(r: Recherche, changements: Partial<Recherche> = {}) {
  const suivante = { ...r, ...changements };
  if (!("page" in changements)) suivante.page = 0;
  const p = new URLSearchParams();
  for (const cle of ["q", "categorie", "niveau", "langue", "diffusion"] as const) {
    const v = suivante[cle];
    if (v) p.set(cle, v);
  }
  if (suivante.page > 0) p.set("page", String(suivante.page + 1));
  const texte = p.toString();
  return texte ? `/catalogue?${texte}` : "/catalogue";
}

export const nombreFiltres = (r: Recherche) => [r.categorie, r.niveau, r.langue, r.diffusion].filter(Boolean).length;

/** Une offre se montre si le cours est en vente avec un prix complet ; sinon on n'invente pas de prix. */
export function prixAffiche(diffusion: string, offre: { enVente: boolean; prixComplet?: number | null } | null):
  { type: "gratuit" } | { type: "prix"; montant: number } | { type: "indisponible" } {
  if (diffusion === "PUBLIC_GRATUIT") return { type: "gratuit" };
  if (offre?.enVente && typeof offre.prixComplet === "number") return { type: "prix", montant: offre.prixComplet };
  return { type: "indisponible" };
}
