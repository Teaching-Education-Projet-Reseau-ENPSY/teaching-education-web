"use client"
import { useSyncExternalStore } from "react"
import { QRCodeSVG } from "qrcode.react"

const sansAbonnement = () => () => {}

/**
 * QR code de la maquette : il ouvre la page de vérification du document. L'adresse est celle du site
 * visité, connue du navigateur seulement ; un cadre vide de même taille tient la place d'ici là.
 */
export function QrVerification({ code, titre }: { code: string; titre: string }) {
  const origine = useSyncExternalStore(sansAbonnement, () => window.location.origin, () => null)
  return (
    <div className="rounded-md bg-qr p-2">
      {origine ? <QRCodeSVG value={`${origine}/verifier/${code}`} size={112} level="M" title={titre} /> : <div className="size-28" />}
    </div>
  )
}
