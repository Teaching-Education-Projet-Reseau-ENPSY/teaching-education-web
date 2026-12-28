import type { Metadata } from "next";
import { CompteFerme } from "@/features/comptes/compte-ferme";

export const metadata: Metadata = { title: "Compte suspendu", robots: { index: false } };

/** Après une fermeture de session pour compte suspendu (403 COMPTE_SUSPENDU de l'API, CU51). */
export default function CompteSuspendu() {
  return <CompteFerme motif="compte-suspendu" />;
}
