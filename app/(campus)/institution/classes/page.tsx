import type { Metadata } from "next";
import { CloudOff, School, ShieldX } from "lucide-react";
import { EnTetePage, EtatVide, Panneau } from "@/components/commun/elements";
import { FormulaireClasse } from "@/features/campus/administrateur";
import { mesClasses, ouNull, programmes } from "@/features/campus/api-campus";
import { ListeClasses } from "@/features/campus/composants";
import { traductions } from "@/i18n/serveur";
import { rolesCourants } from "@/session/serveur";

export const metadata: Metadata = { title: "Classes de l'institution" };

/**
 * Classes de l'institution, vues par son administrateur (campus.yaml) : l'API lui renvoie toutes
 * les classes. Le formulaire propose les programmes publiés, seuls rattachables à une classe.
 */
export default async function ClassesInstitution() {
  const t = await traductions();
  const c = t.campus;
  const a = c.administrateur;
  if (!(await rolesCourants()).includes("ADMINISTRATEUR")) {
    return <EtatVide icone={ShieldX} titre={a.refus.nonAdministrateur} titrePage />;
  }
  // API indisponible : état vide qui le dit, plutôt que la page d'erreur.
  const [classes, listeProgrammes] = await Promise.all([ouNull(mesClasses()), ouNull(programmes())]);
  return (
    <div className="space-y-8">
      <EnTetePage titre={a.classesTitre} description={a.classesDescription} />
      <Panneau className="p-5"><FormulaireClasse programmes={listeProgrammes?.elements ?? []} /></Panneau>
      {!classes
        ? <EtatVide icone={CloudOff} titre={c.listeIndisponible}>{c.listeIndisponibleDetail}</EtatVide>
        : classes.elements.length === 0
          ? <EtatVide icone={School} titre={a.aucuneClasse}>{a.aucuneClasseDetail}</EtatVide>
          : <ListeClasses classes={classes.elements} t={c} base="/institution/classes" total={classes.total} />}
    </div>
  );
}
