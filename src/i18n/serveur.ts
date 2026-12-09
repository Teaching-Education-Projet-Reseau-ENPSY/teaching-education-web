import { cookies } from "next/headers";
import { cookieLangue, estLangue, langueParDefaut, type Langue } from "./config";
import { dictionnaires } from "./dictionnaires";

/** Langue de la requête : le cookie de l'utilisateur, sinon le français. */
export async function langueCourante(): Promise<Langue> {
  const valeur = (await cookies()).get(cookieLangue)?.value;
  return estLangue(valeur) ? valeur : langueParDefaut;
}

/** Textes de l'interface pour un composant serveur. */
export async function traductions() {
  return dictionnaires[await langueCourante()];
}
