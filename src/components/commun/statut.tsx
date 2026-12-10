import { BadgeCheck, Ban, CircleAlert, CircleCheck, CircleDashed, Clock, FileClock, ShieldCheck, Star } from "lucide-react"
import { cn } from "@/lib/utils"

type Ton = "kola" | "hibiscus" | "ochre" | "indigo" | "neutre" | "safran"
const tons: Record<Ton, string> = {
  kola: "bg-kola-soft text-kola",
  hibiscus: "bg-hibiscus-soft text-hibiscus",
  ochre: "bg-ochre-soft text-ochre",
  indigo: "bg-indigo-soft text-indigo",
  safran: "bg-saffron-soft text-saffron-ink",
  neutre: "bg-surface-2 text-ink-2",
}

/** Pastille d'état : toujours une icône et un libellé, jamais la couleur seule. */
export function Pastille({ ton = "neutre", icone: Icone, children, className }: { ton?: Ton; icone?: React.ElementType; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold leading-none", tons[ton], className)}>
      {Icone && <Icone className="size-3.5 shrink-0" aria-hidden />}
      {children}
    </span>
  )
}

export function BadgeInstitutionVerifiee({ nom, className }: { nom?: string; className?: string }) {
  return <Pastille ton="kola" icone={BadgeCheck} className={className}>{nom ? `${nom}, institution vérifiée` : "Institution vérifiée"}</Pastille>
}
export const BadgeCertifiante = ({ par }: { par: string }) => <Pastille ton="indigo" icone={ShieldCheck}>Certifiante par {par}</Pastille>
export const BadgeRecommandee = ({ par }: { par: string }) => <Pastille ton="safran" icone={Star}>Recommandée par {par}</Pastille>

const etats: Record<string, { ton: Ton; icone: React.ElementType; libelle: string }> = {
  BROUILLON: { ton: "neutre", icone: CircleDashed, libelle: "Brouillon" },
  EN_REVUE: { ton: "ochre", icone: FileClock, libelle: "En revue" },
  PUBLIE: { ton: "kola", icone: CircleCheck, libelle: "Publié" },
  PUBLIEE: { ton: "kola", icone: CircleCheck, libelle: "Publiée" },
  CORRIGEE: { ton: "indigo", icone: CircleCheck, libelle: "Corrigée" },
  REFUSE: { ton: "hibiscus", icone: Ban, libelle: "Refusé" },
  RETIRE: { ton: "neutre", icone: Ban, libelle: "Retiré" },
  ARCHIVE: { ton: "neutre", icone: Clock, libelle: "Archivé" },
  ACTIF: { ton: "kola", icone: CircleCheck, libelle: "Actif" },
  INVITE: { ton: "ochre", icone: Clock, libelle: "Invitation envoyée" },
  DESACTIVE: { ton: "neutre", icone: Ban, libelle: "Désactivé" },
  EN_ATTENTE: { ton: "ochre", icone: Clock, libelle: "En attente" },
  VERIFIEE: { ton: "kola", icone: BadgeCheck, libelle: "Vérifiée" },
  REFUSEE: { ton: "hibiscus", icone: Ban, libelle: "Refusée" },
  SUSPENDUE: { ton: "ochre", icone: CircleAlert, libelle: "Suspendue" },
  REVOQUEE: { ton: "hibiscus", icone: Ban, libelle: "Révoquée" },
}
export function Etat({ etat, libelle }: { etat: string; libelle?: string }) {
  const e = etats[etat] ?? { ton: "neutre" as Ton, icone: CircleDashed, libelle: etat }
  return <Pastille ton={e.ton} icone={e.icone}>{libelle ?? e.libelle}</Pastille>
}
