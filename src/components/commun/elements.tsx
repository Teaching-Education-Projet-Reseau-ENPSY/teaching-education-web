import { cn } from "@/lib/utils"
import { montant } from "@/lib/format"

export function Montant({ valeur, className, barre }: { valeur: number; className?: string; barre?: boolean }) {
  return <span className={cn("tabular whitespace-nowrap", barre && "line-through decoration-1", className)}>{valeur === 0 ? "Gratuit" : montant(valeur)}</span>
}

/** Titre de page : un titre, une phrase utile, des actions. Pas d'étiquette décorative. */
export function EnTetePage({ titre, description, actions, className }: { titre: string; description?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold sm:text-3xl">{titre}</h1>
        {description && <p className="mt-2 text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

/** Panneau : carte blanche à ombre douce. */
export function Panneau({ className, children, as: Tag = "section", ...rest }: React.HTMLAttributes<HTMLElement> & { as?: React.ElementType; disabled?: boolean }) {
  return <Tag className={cn("rounded-[var(--radius-sheet)] border border-line/60 bg-surface p-5 shadow-carte sm:p-6", className)} {...rest}>{children}</Tag>
}

export function TitrePanneau({ children, action, id }: { children: React.ReactNode; action?: React.ReactNode; id?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 id={id} className="text-lg font-semibold">{children}</h2>
      {action}
    </div>
  )
}

/** État vide : dit ce qui manque et quoi faire. */
export function EtatVide({ icone: Icone, titre, children, action, titrePage = false }: { icone: React.ElementType; titre: string; children?: React.ReactNode; action?: React.ReactNode; titrePage?: boolean }) {
  const Titre = titrePage ? "h1" : "p"
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-sheet)] border border-dashed border-line px-6 py-10 text-center">
      <Icone className="size-8 text-ink-2" aria-hidden />
      <Titre className="font-heading text-lg font-semibold">{titre}</Titre>
      {children && <p className="max-w-md text-sm text-ink-2">{children}</p>}
      {action}
    </div>
  )
}

/** Étapes d'un parcours (vraie séquence : le numéro a un sens). */
export function Etapes({ etapes, courante }: { etapes: string[]; courante: number }) {
  return (
    <ol className="flex items-center gap-2 text-sm" aria-label="Étapes du paiement">
      {etapes.map((e, i) => (
        <li key={e} className="flex items-center gap-2" aria-current={i === courante ? "step" : undefined}>
          <span className={cn("flex size-7 items-center justify-center rounded-full border text-xs font-bold tabular",
            i < courante && "border-kola bg-kola text-surface",
            i === courante && "border-ink bg-ink text-paper",
            i > courante && "border-line text-ink-2")}>{i + 1}</span>
          <span className={cn("hidden sm:inline", i === courante ? "font-semibold" : "text-ink-2")}>{e}</span>
          {i < etapes.length - 1 && <span className="h-px w-4 bg-line sm:w-8" aria-hidden />}
        </li>
      ))}
    </ol>
  )
}
