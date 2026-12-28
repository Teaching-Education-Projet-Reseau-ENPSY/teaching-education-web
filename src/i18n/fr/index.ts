import { accueil } from "./accueil";
import { campus } from "./campus";
import { catalogue } from "./catalogue";
import { commun } from "./commun";
import { comptes } from "./comptes";
import { structure } from "./structure";

/**
 * Dictionnaire de référence. Chaque module ajoute SON fichier (fr/<module>.ts et en/<module>.ts)
 * et l'enregistre ici : on évite ainsi que dix personnes modifient le même fichier.
 */
export const fr = { commun, structure, accueil, comptes, campus, catalogue };
export type Dictionnaire = typeof fr;
