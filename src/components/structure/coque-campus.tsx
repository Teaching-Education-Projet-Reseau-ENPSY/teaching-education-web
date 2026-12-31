"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { BadgeCheck, Ellipsis, Lock, Store } from "lucide-react"
import { Logo } from "@/components/marque/logo"
import { MotifNdop } from "@/components/marque/motif-ndop"
import { BasculeLangue } from "@/components/structure/langue"
import { BasculeTheme } from "@/components/structure/theme"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useTraduction } from "@/i18n/client"
import { estActif, navigationCampus, navigationPlateforme } from "@/navigation/navigation"
import type { RoleCampus, RolePlateforme } from "@/session/moi"
import { cn } from "@/lib/utils"

/**
 * Institution lue dans le module institutions (M3) ; sans `sigle` ni `verifiee`, libellés
 * génériques. `nonReliee` : pas encore d'organisation Kernel, un bandeau le dit.
 */
export type InstitutionAffichee = { nom: string; sigle?: string; verifiee?: boolean; nonReliee?: boolean }
export type UtilisateurAffiche = { nom: string; initiales: string; detail?: string }

/**
 * Coque du campus privé. Le bandeau marine à motif ndop rappelle en permanence qu'on est dans
 * l'espace fermé d'une institution, séparé du marché public. La navigation dépend des rôles
 * campus de l'utilisateur dans cette institution (GET /api/moi).
 */
export function CoqueCampus({ institution, utilisateur, roles, rolesPlateforme = [], compte, cloche, children }: {
  institution: InstitutionAffichee
  utilisateur: UtilisateurAffiche
  roles: readonly RoleCampus[]
  /** Rôles globaux de la plateforme (affiche la section admin plateforme si ADMINISTRATEUR). */
  rolesPlateforme?: readonly RolePlateforme[]
  /** Menu de compte (profil, déconnexion) ; à défaut, les initiales seules. */
  compte?: React.ReactNode
  /** Cloche de notifications (optionnel, géré par M9). */
  cloche?: React.ReactNode
  children: React.ReactNode
}) {
  const chemin = usePathname()
  const { t } = useTraduction()
  const c = t.structure.campus
  const sections = navigationCampus(t, roles)
  const sectionsPlateforme = navigationPlateforme(t, rolesPlateforme)
  const toutes = [...sections, ...sectionsPlateforme]
  const liens = toutes.flatMap(s => s.liens)
  const libelleRoles = roles.map(r => t.structure.roles[r]).join(", ")
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="relative overflow-hidden bg-band text-on-indigo dark:text-ink">
        <MotifNdop className="absolute inset-0 text-on-indigo dark:text-ink" opacite={0.16} />
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
          <Logo inverse />
          <div className="flex min-w-0 items-center gap-2 border-l border-current/25 pl-4">
            <div className="min-w-0">
              <p className="truncate font-heading font-semibold leading-tight">{institution.nom}</p>
              {institution.verifiee && <p className="flex items-center gap-1.5 text-xs opacity-85"><BadgeCheck className="size-3.5" aria-hidden /> {c.institutionVerifiee}</p>}
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/catalogue" className="hidden items-center gap-2 rounded-full bg-saffron px-3.5 py-2 text-sm font-semibold text-on-saffron hover:bg-saffron-hover sm:inline-flex">
              <Store className="size-4" aria-hidden /> {c.marchePublic}
            </Link>
            <BasculeLangue className="hover:bg-on-indigo/15 dark:hover:bg-ink/10" />
            <BasculeTheme className="hover:bg-on-indigo/15 dark:hover:bg-ink/10" />
            {cloche}
            {compte ?? (
              <span className="flex size-9 items-center justify-center rounded-full bg-on-indigo/15 text-sm font-bold dark:bg-ink/15" title={`${utilisateur.nom}, ${libelleRoles}`} aria-label={`${utilisateur.nom}, ${libelleRoles}`}>{utilisateur.initiales}</span>
            )}
          </div>
        </div>
        <p className="relative flex items-center gap-2 border-b border-line bg-indigo-soft px-4 py-2 text-xs text-ink sm:px-6">
          <Lock className="size-3.5 shrink-0" aria-hidden />
          <span className="mx-auto w-full max-w-7xl">{institution.sigle ? c.espacePrive(institution.sigle) : c.espacePriveGenerique}</span>
        </p>
        {institution.nonReliee && (
          <div role="status" className="border-b border-line bg-ochre/10 px-4 py-2 text-sm sm:px-6">
            <p className="mx-auto w-full max-w-7xl"><strong className="font-semibold">{c.nonRelie}</strong> {c.nonRelieDetail}</p>
          </div>
        )}
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-8 px-4 pb-24 pt-6 sm:px-6 lg:pb-10">
        <nav aria-label={c.navigation} className="sticky top-6 hidden h-fit w-56 shrink-0 lg:block">
          <p className="mb-3 px-3 text-sm text-ink-2">{utilisateur.nom}<br /><span className="text-xs">{utilisateur.detail ?? libelleRoles}</span></p>
          {toutes.map((s) => (
            <div key={s.titre} className="mb-4">
              {toutes.length > 1 && <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-ink-2">{s.titre}</p>}
              <ul className="space-y-1">
                {s.liens.map((n) => {
                  const actif = estActif(chemin, n.href)
                  return (
                    <li key={n.href}>
                      <Link href={n.href} aria-current={actif ? "page" : undefined}
                        className={cn("flex items-center gap-3 rounded-[var(--radius)] px-3 py-2.5 text-sm font-medium",
                          actif ? "bg-indigo text-on-indigo" : "text-ink-2 hover:bg-surface hover:text-ink")}>
                        <n.icone className="size-4" aria-hidden /> {n.libelle}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>
        <main id="contenu" className="min-w-0 flex-1">{children}</main>
      </div>
      {/* Mobile : barre du bas. Au-delà de cinq entrées, les dernières passent sous « Plus ». */}
      <nav aria-label={c.navigation} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface lg:hidden">
        <ul className="flex">
          {(liens.length > 5 ? liens.slice(0, 4) : liens).map((n) => {
            const actif = estActif(chemin, n.href)
            return (
              <li key={n.href} className="flex-1">
                <Link href={n.href} aria-current={actif ? "page" : undefined}
                  className={cn("flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[0.7rem] font-medium", actif ? "text-indigo" : "text-ink-2")}>
                  <n.icone className="size-5" aria-hidden /><span className="text-center leading-tight">{n.libelle}</span>
                </Link>
              </li>
            )
          })}
          {liens.length > 5 && (
            <li className="flex-1">
              <Sheet>
                <SheetTrigger className="flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 text-[0.7rem] font-medium text-ink-2">
                  <Ellipsis className="size-5" aria-hidden /><span>{c.plus}</span>
                </SheetTrigger>
                <SheetContent side="bottom" className="bg-surface p-6">
                  <SheetTitle className="font-heading">{c.navigation}</SheetTitle>
                  {toutes.map((s) => (
                    <div key={s.titre} className="mt-4">
                      {toutes.length > 1 && <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-ink-2">{s.titre}</p>}
                      {s.liens.map((n) => (
                        <Link key={n.href} href={n.href} aria-current={estActif(chemin, n.href) ? "page" : undefined}
                          className="flex items-center gap-3 rounded-[var(--radius)] px-3 py-3 font-medium hover:bg-surface-2">
                          <n.icone className="size-4" aria-hidden /> {n.libelle}
                        </Link>
                      ))}
                    </div>
                  ))}
                </SheetContent>
              </Sheet>
            </li>
          )}
        </ul>
      </nav>
    </div>
  )
}
