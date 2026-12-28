import { EnteteMarche, PiedMarche } from "@/components/structure/entete-marche";
import { MenuCompte } from "@/features/comptes/menu-compte";
import { identiteCourante } from "@/session/serveur";

/** Coque de l'espace notifications : accessible à tout utilisateur connecté, sans exiger une institution. */
export default async function LayoutNotifications({ children }: { children: React.ReactNode }) {
  const identite = await identiteCourante();
  return (
    <>
      <EnteteMarche compte={identite ? <MenuCompte identite={identite} /> : undefined} />
      <main id="contenu" className="mx-auto max-w-3xl px-4 py-10 sm:px-6">{children}</main>
      <PiedMarche />
    </>
  );
}
