"use client";
import { ErreurCampus } from "@/features/comptes/erreur-campus";

export default function Erreur({ reset }: { error: Error; reset: () => void }) {
  return <ErreurCampus reset={reset} />;
}
