import { accueil } from "./accueil";
import { campus } from "./campus";
import { catalogue } from "./catalogue";
import { commun } from "./commun";
import { comptes } from "./comptes";
import { plateforme } from "./plateforme";
import { structure } from "./structure";
import { vendeur } from "./vendeur";
import { verification } from "./verification";

/**
 * Dictionnaire de référence. Chaque module ajoute SON fichier (fr/<module>.ts et en/<module>.ts)
 * et l'enregistre ici : on évite ainsi que dix personnes modifient le même fichier.
 */
export const fr = { commun, structure, accueil, comptes, campus, catalogue, plateforme, verification, vendeur };
export type Dictionnaire = typeof fr;
