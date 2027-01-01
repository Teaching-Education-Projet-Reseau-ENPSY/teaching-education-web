import { DevoirsEtudiantView } from "@/features/evaluation/components/DevoirsEtudiantView";

export default function DevoirsPage() {
  // Le contexte d'authentification (jeton + institutionId) sera injecté par le socle commun (M2).
  return <DevoirsEtudiantView ctx={{ accessToken: "", institutionId: "" }} />;
}
