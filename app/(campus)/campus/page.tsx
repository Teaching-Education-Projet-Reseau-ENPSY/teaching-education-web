import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { EnTetePage, EtatVide, Panneau, TitrePanneau } from "@/components/commun/elements";
import { mesClasses } from "@/features/campus/api-campus";
import { ListeClasses } from "@/features/campus/composants";
import { traductions } from "@/i18n/serveur";

export const metadata: Metadata = { title: "Mon campus" };

/**
 * Accueil de l'étudiant (CU18) : ses classes actives. Les panneaux « À rendre » et « Mon
 * semestre » de la maquette viendront avec les écrans du module évaluation (M5).
 */
export default async function AccueilCampus() {
  const t = await traductions();
  const c = t.campus;
  const classes = (await mesClasses()).elements.filter(x => !x.archivee);
  return (
    <div className="space-y-8">
      <EnTetePage titre={c.accueil.titre} description={c.accueil.description} />
      <Panneau aria-labelledby="titre-mes-classes">
        <TitrePanneau id="titre-mes-classes" action={<Link href="/campus/classes" className="text-sm font-semibold text-indigo hover:underline">{c.accueil.toutesLesClasses}</Link>}>
          {c.accueil.mesClasses}
        </TitrePanneau>
        {classes.length === 0
          ? <EtatVide icone={BookOpen} titre={c.classes.aucune}>{c.classes.aucuneDetail}</EtatVide>
          : <ListeClasses classes={classes} t={c} />}
      </Panneau>
    </div>
  );
}
