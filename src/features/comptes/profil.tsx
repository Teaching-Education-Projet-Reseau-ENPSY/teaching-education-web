import { BadgeCheck, CircleAlert } from "lucide-react"
import { Pastille } from "@/components/commun/statut"
import type { Dictionnaire } from "@/i18n/dictionnaires"

/**
 * État de vérification de l'adresse. La vérification elle-même se fait sur YowAuth (SSO) : le web
 * n'appelle plus les routes email-verification du Kernel.
 */
export function StatutEmail({ verifie, p }: { verifie: boolean; p: Dictionnaire["comptes"]["profil"] }) {
  if (verifie) return <Pastille ton="kola" icone={BadgeCheck}>{p.emailVerifie}</Pastille>
  return (
    <div className="space-y-2">
      <Pastille ton="ochre" icone={CircleAlert}>{p.emailNonVerifie}</Pastille>
      <p className="text-sm text-ink-2">{p.aideNonVerifie}</p>
    </div>
  )
}
