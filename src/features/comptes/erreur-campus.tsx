"use client";
import { RefreshCw } from "lucide-react";
import { EtatVide } from "@/components/commun/elements";
import { Button } from "@/components/ui/button";
import { useTraduction } from "@/i18n/client";

/** Le campus ou l'API ne répond pas : on le dit, et on propose de réessayer. */
export function ErreurCampus({ reset }: { reset: () => void }) {
  const { t } = useTraduction();
  return (
    <main id="contenu" className="mx-auto max-w-lg px-4 py-20">
      <EtatVide icone={RefreshCw} titre={t.commun.erreurInattendue} titrePage
        action={<Button onClick={reset}>{t.commun.reessayer}</Button>}>
        {t.comptes.connexion.campusIndisponible}
      </EtatVide>
    </main>
  );
}
