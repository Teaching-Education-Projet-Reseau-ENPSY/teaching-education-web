import { Construction } from "lucide-react";
import { EtatVide } from "@/components/commun/elements";
import { traductions } from "@/i18n/serveur";

/** Page provisoire du socle, à remplacer par le module responsable. */
export async function EnConstruction() {
  const t = await traductions();
  return <EtatVide icone={Construction} titre={t.commun.enConstruction} titrePage>{t.commun.enConstructionDetail}</EtatVide>;
}
