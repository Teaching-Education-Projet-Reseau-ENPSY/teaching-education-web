import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { EnTetePage, EtatVide } from "@/components/commun/elements";
import { mesClasses } from "@/features/campus/api-campus";
import { ListeClasses } from "@/features/campus/composants";
import { traductions } from "@/i18n/serveur";

export const metadata: Metadata = { title: "Mes classes" };

/** CU18 : classes de l'utilisateur dans l'institution choisie (l'API filtre selon son rôle). */
export default async function MesClasses() {
  const t = await traductions();
  const c = t.campus;
  const lecture = await mesClasses();
  const classes = lecture.elements;
  return (
    <div className="space-y-6">
      <EnTetePage titre={c.classes.titre} description={c.classes.description} />
      {classes.length === 0
        ? <EtatVide icone={BookOpen} titre={c.classes.aucune}>{c.classes.aucuneDetail}</EtatVide>
        : <ListeClasses classes={classes} t={c} total={lecture.total} />}
    </div>
  );
}
