import { BookOpen, ClipboardCheck, FileSignature, GraduationCap, LayoutDashboard, Network, PenLine, School, Users } from "lucide-react";
import type { Dictionnaire } from "@/i18n/dictionnaires";
import type { RoleCampus } from "@/session/moi";

/**
 * Navigation selon le rôle. Un lien n'apparaît que pour les rôles qui peuvent s'en servir ;
 * l'API refuse de toute façon ce que le rôle n'autorise pas (RF-CPT-02).
 *
 * Pour ajouter un écran : ajoutez son lien ici (et son libellé dans i18n/<langue>/structure.ts).
 */
export type LienNavigation = { href: string; libelle: string; icone: React.ElementType };
export type SectionNavigation = { role: RoleCampus; titre: string; liens: LienNavigation[] };

export function liensMarche(t: Dictionnaire) {
  const m = t.structure.marche;
  return [
    { href: "/", libelle: m.accueil },
    { href: "/catalogue", libelle: m.catalogue },
    { href: "/mes-achats", libelle: m.mesAchats },
    { href: "/vendeur", libelle: m.vendre },
    { href: "/verifier", libelle: m.verifier }
  ];
}

/** Ordre d'affichage quand un compte campus cumule plusieurs rôles. */
const ordreRoles: RoleCampus[] = ["ETUDIANT", "FORMATEUR", "ADMINISTRATEUR"];

export function navigationCampus(t: Dictionnaire, roles: readonly RoleCampus[]): SectionNavigation[] {
  const c = t.structure.campus;
  const sections: Record<RoleCampus, SectionNavigation> = {
    ETUDIANT: {
      role: "ETUDIANT",
      titre: c.sectionEtudiant,
      liens: [
        { href: "/campus", libelle: c.accueil, icone: LayoutDashboard },
        { href: "/campus/classes", libelle: c.mesClasses, icone: BookOpen },
        { href: "/campus/devoirs", libelle: c.devoirs, icone: PenLine },
        { href: "/campus/notes", libelle: c.mesNotes, icone: GraduationCap }
      ]
    },
    FORMATEUR: {
      role: "FORMATEUR",
      titre: c.sectionFormateur,
      liens: [
        { href: "/campus/formateur/classes", libelle: c.classesEnseignees, icone: School },
        { href: "/campus/formateur", libelle: c.depotsACorriger, icone: ClipboardCheck },
        { href: "/campus/formateur/notes", libelle: c.saisieNotes, icone: GraduationCap }
      ]
    },
    ADMINISTRATEUR: {
      role: "ADMINISTRATEUR",
      titre: c.sectionAdministrateur,
      liens: [
        { href: "/institution", libelle: c.tableauDeBord, icone: LayoutDashboard },
        { href: "/institution/structure", libelle: c.structureAcademique, icone: Network },
        { href: "/institution/programmes", libelle: c.programmes, icone: BookOpen },
        { href: "/institution/classes", libelle: c.classes, icone: School },
        { href: "/institution/membres", libelle: c.membres, icone: Users },
        { href: "/institution/documents", libelle: c.documents, icone: FileSignature }
      ]
    }
  };
  return ordreRoles.filter(r => roles.includes(r)).map(r => sections[r]);
}

/** Lien actif : la page elle-même, ou une sous-page (sauf pour les racines d'espace). */
export function estActif(chemin: string, href: string, racines = ["/", "/campus", "/institution", "/campus/formateur"]) {
  if (chemin === href) return true;
  return !racines.includes(href) && chemin.startsWith(`${href}/`);
}
