"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Lock, Menu } from "lucide-react"
import { Logo } from "@/components/marque/logo"
import { BasculeLangue } from "@/components/structure/langue"
import { BasculeTheme } from "@/components/structure/theme"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useTraduction } from "@/i18n/client"
import { estActif, liensMarche } from "@/navigation/navigation"
import { cn } from "@/lib/utils"

/**
 * En-tête du marché public.
 * - `actions` : emplacement libre avant les boutons (le panier de M7 s'y branche).
 * - `compte` : remplace le bouton « Se connecter » une fois l'utilisateur connecté (menu de compte).
 * - `cloche` : cloche de notifications (visible pour tout utilisateur connecté, y compris les apprenants du marché).
 */
export function EnteteMarche({ actions, compte, cloche }: { actions?: React.ReactNode; compte?: React.ReactNode; cloche?: React.ReactNode }) {
  const chemin = usePathname()
  const { t } = useTraduction()
  const m = t.structure.marche
  const liens = liensMarche(t)
  return (
    <header className="sticky top-0 z-40 bg-band text-white">
      <div className="mx-auto flex h-18 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Logo inverse />
        <nav aria-label={m.navigation} className="ml-auto hidden items-center gap-0.5 xl:flex">
          {liens.map((l) => {
            const actif = estActif(chemin, l.href)
            return (
              <Link key={l.href} href={l.href} aria-current={actif ? "page" : undefined}
                className={cn("whitespace-nowrap rounded-full px-2.5 py-2 font-heading text-sm font-medium text-white/85 hover:text-white",
                  actif && "text-white underline decoration-saffron decoration-2 underline-offset-[10px]")}>
                {l.libelle}
              </Link>
            )
          })}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1 xl:ml-3">
          <Link href="/campus" className="hidden items-center gap-2 whitespace-nowrap rounded-full bg-saffron px-4 py-2 font-heading text-sm font-semibold text-on-saffron hover:bg-saffron-hover sm:inline-flex">
            <Lock className="size-4" aria-hidden /> {m.monCampus}
          </Link>
          {actions}
          {cloche}
          <BasculeLangue className="rounded-full hover:bg-white/10" />
          <BasculeTheme className="rounded-full hover:bg-white/10" />
          {compte ?? (
            <Link href="/connexion" className="hidden whitespace-nowrap rounded-full border border-white/60 px-4 py-2 font-heading text-sm font-semibold hover:bg-white/10 sm:inline-flex">{m.seConnecter}</Link>
          )}
          <Sheet>
            <SheetTrigger className="inline-flex size-10 items-center justify-center rounded-full hover:bg-white/10 xl:hidden" aria-label={m.ouvrirMenu}>
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-surface p-6">
              <SheetTitle className="font-heading">{m.menu}</SheetTitle>
              <nav className="mt-6 flex flex-col gap-1" aria-label={m.navigation}>
                {liens.map((l) => <Link key={l.href} href={l.href} className="rounded-[var(--radius)] px-3 py-3 font-medium hover:bg-surface-2">{l.libelle}</Link>)}
                <Link href="/campus" className="mt-4 inline-flex items-center gap-2 rounded-full bg-saffron px-4 py-3 font-heading font-semibold text-on-saffron"><Lock className="size-4" aria-hidden /> {m.monCampus}</Link>
                {!compte && <Link href="/connexion" className="rounded-[var(--radius)] px-3 py-3 font-medium hover:bg-surface-2">{m.seConnecter}</Link>}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}

export function PiedMarche() {
  const { t } = useTraduction()
  const m = t.structure.marche
  return (
    <footer className="bg-nuit text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 text-sm sm:grid-cols-[1.4fr_1fr] sm:px-6">
        <div className="space-y-4">
          <Logo inverse />
          <p className="max-w-xs leading-relaxed text-white/75">{m.piedDescription}</p>
        </div>
        <div className="space-y-3">
          <p className="font-heading text-base font-semibold">{m.piedMarche}</p>
          <Link href="/catalogue" className="block text-white/75 hover:text-white">{m.catalogue}</Link>
          <Link href="/verifier" className="block text-white/75 hover:text-white">{m.verifier}</Link>
          <Link href="/vendeur" className="block text-white/75 hover:text-white">{m.vendre}</Link>
          <Link href="/aide" className="block text-white/75 hover:text-white">{m.aide}</Link>
        </div>
      </div>
      <div className="border-t border-white/15">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-white/60 sm:px-6">{m.piedCredits}</p>
      </div>
    </footer>
  )
}
