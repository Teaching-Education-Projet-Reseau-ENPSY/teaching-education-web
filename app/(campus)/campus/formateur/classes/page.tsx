import type { Metadata } from "next";
import { School } from "lucide-react";
import { EnTetePage, EtatVide } from "@/components/commun/elements";
import { mesClasses } from "@/features/campus/api-campus";
import { ListeClasses } from "@/features/campus/composants";
import { traductions } from "@/i18n/serveur";

export const metadata: Metadata = { title: "Classes enseignées" };

/** Classes du formateur dans l'institution choisie : l'API ne renvoie que celles où il est affecté. */
export default async function ClassesEnseignees() {
  const t = await traductions();
  const c = t.campus;
  const lecture = await mesClasses();
  const classes = lecture.elements;
  return (
    <div className="space-y-6">
      <EnTetePage titre={c.formateur.classesTitre} description={c.formateur.classesDescription} />
      {classes.length === 0
        ? <EtatVide icone={School} titre={c.formateur.aucuneClasse}>{c.formateur.aucuneClasseDetail}</EtatVide>
        : <ListeClasses classes={classes} t={c} base="/campus/formateur/classes" total={lecture.total} />}
    </div>
  );
}
