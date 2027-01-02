/**
 * Règles pures de la certification (contrat certification.yaml, M6), testables sans serveur.
 * Un code public compte 20 caractères de l'alphabet base 32 (A à Z, 2 à 7) ; tirets, espaces et
 * casse sont ignorés à la saisie, comme CodeDocument.normaliser côté API.
 */
const LONGUEUR_CODE = 20;

/** Code saisi, normalisé ; null s'il ne peut pas être un code (inutile d'interroger l'API). */
export function normaliserCode(saisi: string): string | null {
  const code = saisi.replace(/[\s-]/g, "").toUpperCase();
  return new RegExp(`^[A-Z2-7]{${LONGUEUR_CODE}}$`).test(code) ? code : null;
}

/** Lisible : groupes de quatre séparés par des tirets, comme sur le document imprimé. */
export const codeLisible = (code: string) => code.replace(/(.{4})(?!$)/g, "$1-");

/** Empreinte SHA-256 en hexadécimal, la forme attendue par POST …/empreinte. */
export const empreinteValide = (v: string) => /^[0-9a-f]{64}$/i.test(v);

export const enHexadecimal = (octets: ArrayBuffer) => Array.from(new Uint8Array(octets), o => o.toString(16).padStart(2, "0")).join("");

export type Verdict = "valide" | "altere" | "emetteurSuspendu" | "emetteurRevoque" | "revoque";

/**
 * Ce qu'on annonce en premier au visiteur (CU40). Un document révoqué ou altéré ne fait pas foi ;
 * un document valide dont l'émetteur a perdu son habilitation depuis reste valide, mais on le dit.
 */
export function verdict(d: { etat: string; integrite?: string | null; etatEmetteur: string }): Verdict {
  if (d.etat === "REVOQUE") return "revoque";
  if (d.integrite === "ALTEREE") return "altere";
  if (d.etatEmetteur === "REVOQUEE") return "emetteurRevoque";
  if (d.etatEmetteur === "SUSPENDUE") return "emetteurSuspendu";
  return "valide";
}
