import { redirect } from "next/navigation";

/** Accueil de l'espace vendeur. Le relevé de ventes (M7) prendra cette place. */
export default function EspaceVendeur() {
  redirect("/vendeur/cours");
}
