"use client";
import { RefreshCw } from "lucide-react";
import { EtatVide } from "@/components/commun/elements";
import { Button } from "@/components/ui/button";
import { useTraduction } from "@/i18n/client";

export default function ErreurVendeur({ reset }: { error: Error; reset: () => void }) {
  const { t } = useTraduction();
  return (
    <div className="mx-auto max-w-lg px-4 py-20">
      <EtatVide icone={RefreshCw} titre={t.vendeur.indisponible} titrePage action={<Button onClick={reset}>{t.commun.reessayer}</Button>}>
        {t.vendeur.indisponibleDetail}
      </EtatVide>
    </div>
  );
}
