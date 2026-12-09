import type { Metadata } from "next";
import { EnTetePage, Panneau } from "@/components/commun/elements";
import { CoqueCampus } from "@/components/structure/coque-campus";

export const metadata: Metadata = { title: "Socle : coque du campus", robots: { index: false } };

/**
 * Aperçu de la coque du campus avec des données de démonstration, pour développer les écrans
 * campus avant que la session soit branchée. Les vraies pages campus liront /api/moi.
 */
export default function SocleCampus() {
  return (
    <CoqueCampus
      institution={{ nom: "Institut Supérieur du Littoral", sigle: "ISL", verifiee: true }}
      utilisateur={{ nom: "Utilisateur de démonstration", initiales: "UD" }}
      roles={["ETUDIANT", "FORMATEUR", "ADMINISTRATEUR"]}
    >
      <EnTetePage titre="Coque du campus" description="Un compte qui cumule les trois rôles voit les trois sections de navigation." />
      <Panneau className="mt-6">Le contenu de chaque écran campus se place ici.</Panneau>
    </CoqueCampus>
  );
}
