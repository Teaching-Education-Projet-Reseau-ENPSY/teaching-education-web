"use client"
import { useTransition } from "react"
import Link from "next/link"
import { ArrowLeftRight, LogOut, UserRound } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useTraduction } from "@/i18n/client"
import { cn } from "@/lib/utils"
import type { Identite } from "@/session/serveur"
import { deconnecter } from "./actions"

/** Menu de l'utilisateur connecté : identité, changement de campus, déconnexion. */
export function MenuCompte({ identite, changerCampus = false, className }: { identite: Identite; changerCampus?: boolean; className?: string }) {
  const { t } = useTraduction()
  const m = t.comptes.menu
  const [enCours, demarrer] = useTransition()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`${m.compte} : ${identite.nom}`}
        className={cn("flex size-9 items-center justify-center rounded-full bg-white/15 text-sm font-bold hover:bg-white/25", className)}>
        {identite.initiales}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-60 p-1.5">
        <div className="px-1.5 py-2 text-sm">
          <p className="truncate font-semibold">{identite.nom}</p>
          {identite.email && identite.email !== identite.nom && <p className="truncate text-xs text-ink-2">{identite.email}</p>}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/compte" />}>
          <UserRound aria-hidden /> {m.monProfil}
        </DropdownMenuItem>
        {changerCampus && (
          <DropdownMenuItem render={<Link href="/choix-campus" />}>
            <ArrowLeftRight aria-hidden /> {m.changerCampus}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem variant="destructive" disabled={enCours} onClick={() => demarrer(() => deconnecter())}>
          <LogOut aria-hidden /> {m.seDeconnecter}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
