"use server";
import { redirect } from "next/navigation";
import { adresseRecherche, lireRecherche } from "./regles";

/**
 * Recherche et filtres du catalogue : renvoie vers une adresse propre (/catalogue?q=…&niveau=…),
 * sans les champs vides qu'enverrait un formulaire GET. Fonctionne aussi sans JavaScript.
 */
export async function chercher(formulaire: FormData) {
  const champs = Object.fromEntries([...formulaire.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
  redirect(adresseRecherche(lireRecherche(champs)));
}
