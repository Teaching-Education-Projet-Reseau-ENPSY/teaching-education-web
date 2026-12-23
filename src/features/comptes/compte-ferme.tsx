import Link from "next/link";
import { ShieldOff, UserX } from "lucide-react";
import { EtatVide } from "@/components/commun/elements";
import { buttonVariants } from "@/components/ui/button";
import { traductions } from "@/i18n/serveur";
import type { MotifFermeture } from "@/session/fermeture";

/**
 * Page d'arrivée après une fermeture de session imposée par l'API : compte supprimé (CU02, 3a) ou
 * suspendu (CU51). Publique : la session n'existe plus quand on arrive ici.
 */
export async function CompteFerme({ motif }: { motif: MotifFermeture }) {
  const t = await traductions();
  const f = t.comptes.fermeture;
  const texte = motif === "compte-supprime" ? f.supprime : f.suspendu;
  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <EtatVide icone={motif === "compte-supprime" ? UserX : ShieldOff} titre={texte.titre} titrePage
        action={<Link href="/" className={buttonVariants({ variant: "outline" })}>{f.accueil}</Link>}>
        {texte.texte}
      </EtatVide>
    </div>
  );
}
