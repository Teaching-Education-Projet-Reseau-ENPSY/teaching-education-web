import type { Dictionnaire } from "../fr";
import { accueil } from "./accueil";
import { campus } from "./campus";
import { catalogue } from "./catalogue";
import { commun } from "./commun";
import { comptes } from "./comptes";
import { plateforme } from "./plateforme";
import { structure } from "./structure";
import { vendeur } from "./vendeur";
import { verification } from "./verification";

export const en: Dictionnaire = { commun, structure, accueil, comptes, campus, catalogue, plateforme, verification, vendeur };
