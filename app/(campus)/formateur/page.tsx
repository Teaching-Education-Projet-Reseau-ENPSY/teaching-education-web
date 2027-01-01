import { FormateurDepotsView } from "@/features/evaluation/components/FormateurDepotsView";

export default function FormateurDepotsPage() {
  // Le contexte d'authentification (jeton + institutionId) sera injecté par le socle commun (M2).
  return <FormateurDepotsView ctx={{ accessToken: "", institutionId: "" }} />;
}
