import { FormateurNotesView } from "@/features/evaluation/components/FormateurNotesView";

export default function FormateurNotesPage() {
  // Le contexte d'authentification (jeton + institutionId) sera injecté par le socle commun (M2).
  return <FormateurNotesView ctx={{ accessToken: "", institutionId: "" }} />;
}
