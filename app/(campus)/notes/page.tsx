import { NotesEtudiantView } from "@/features/evaluation/components/NotesEtudiantView";

export default function NotesPage() {
  // Le contexte d'authentification (jeton + institutionId) sera injecté par le socle commun (M2).
  return <NotesEtudiantView ctx={{ accessToken: "", institutionId: "" }} />;
}
