import { ReglementNotesView } from "@/features/evaluation/components/ReglementNotesView";

export default function ReglementsPage() {
  // Le contexte d'authentification (jeton + institutionId) sera injecté par le socle commun (M2).
  return <ReglementNotesView ctx={{ accessToken: "", institutionId: "" }} />;
}
