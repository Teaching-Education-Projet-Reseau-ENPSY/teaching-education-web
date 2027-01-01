"use client";

import { useState } from "react";
import { evaluationFr } from "@/i18n/fr/evaluation";
import type { EvaluationApiContext } from "../api";
import {
  useCorrigerNote,
  useEvaluations,
  useNotesEvaluation,
  usePublierNotes,
  useSaisirNote,
} from "../hooks";
import type { TypeAbsence } from "../types";

interface Props {
  ctx: EvaluationApiContext;
}

export function FormateurNotesView({ ctx }: Props) {
  const t = evaluationFr;
  const { data: evaluationsPage, isLoading: loadingEvals } = useEvaluations(ctx);
  const [selectedEvalId, setSelectedEvalId] = useState("");
  const activeEvalId = selectedEvalId || evaluationsPage?.contenu[0]?.id || "";

  const { data: notesPage, isLoading: loadingNotes } = useNotesEvaluation(ctx, activeEvalId);
  const saisirNote = useSaisirNote(ctx, activeEvalId);
  const publierNotes = usePublierNotes(ctx, activeEvalId);
  const corrigerNote = useCorrigerNote(ctx, activeEvalId);

  const [etudiantId, setEtudiantId] = useState("");
  const [valeur, setValeur] = useState("");
  const [absence, setAbsence] = useState<TypeAbsence>("AUCUNE");

  const [corrections, setCorrections] = useState<Record<string, { valeur: string; motif: string }>>(
    {},
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSaisir = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!etudiantId.trim() || !activeEvalId) return;
    setErrorMsg(null);
    await saisirNote.mutateAsync({
      etudiantId: etudiantId.trim(),
      valeur: absence === "AUCUNE" && valeur !== "" ? Number(valeur) : null,
      absence,
    });
    setEtudiantId("");
    setValeur("");
    setAbsence("AUCUNE");
  };

  const handleCorriger = async (noteId: string) => {
    const entry = corrections[noteId];
    if (!entry?.motif?.trim()) {
      setErrorMsg(t.formateurNotes.reasonRequired);
      return;
    }
    const num = Number(entry.valeur);
    if (Number.isNaN(num)) return;
    setErrorMsg(null);
    await corrigerNote.mutateAsync({
      noteId,
      body: { nouvelleValeur: num, motif: entry.motif.trim() },
    });
  };

  return (
    <section className="shell">
      <h1>{t.formateurNotes.title}</h1>
      <p>{t.formateurNotes.subtitle}</p>

      {loadingEvals ? (
        <p>{t.common.loading}</p>
      ) : (
        <div>
          <label>
            {t.formateurNotes.selectEvaluation}
            <select
              value={activeEvalId}
              onChange={(e) => setSelectedEvalId(e.target.value)}
            >
              {evaluationsPage?.contenu.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.titre} ({ev.type} — {ev.statut})
                </option>
              ))}
            </select>
          </label>
          {activeEvalId && (
            <button
              type="button"
              disabled={publierNotes.isPending}
              onClick={() => publierNotes.mutate()}
            >
              {t.formateurNotes.publishAll}
            </button>
          )}
        </div>
      )}

      {errorMsg && <p>{errorMsg}</p>}

      {activeEvalId && (
        <form onSubmit={handleSaisir} className="card">
          <h3>{t.formateurNotes.enterGrade}</h3>
          <input
            type="text"
            placeholder={t.formateurNotes.studentId}
            value={etudiantId}
            onChange={(e) => setEtudiantId(e.target.value)}
          />
          <select
            value={absence}
            onChange={(e) => setAbsence(e.target.value as TypeAbsence)}
          >
            <option value="AUCUNE">{t.formateurNotes.absenceNone}</option>
            <option value="JUSTIFIEE">{t.formateurNotes.absenceJustified}</option>
            <option value="NON_JUSTIFIEE">{t.formateurNotes.absenceUnjustified}</option>
          </select>
          {absence === "AUCUNE" && (
            <input
              type="number"
              step="0.25"
              min="0"
              max="20"
              placeholder={t.common.grade}
              value={valeur}
              onChange={(e) => setValeur(e.target.value)}
            />
          )}
          <button type="submit" disabled={saisirNote.isPending}>
            {t.common.save}
          </button>
        </form>
      )}

      {loadingNotes && activeEvalId && <p>{t.common.loading}</p>}

      {notesPage?.contenu.map((note) => (
        <div key={note.id} className="card">
          <p>
            <strong>{t.formateurNotes.studentId}:</strong> {note.etudiantId} —{" "}
            {note.absence !== "AUCUNE" ? note.absence : `${note.valeur ?? "-"}/20`} ({note.statut})
          </p>
          {note.statut !== "BROUILLON" && (
            <div>
              <input
                type="number"
                step="0.25"
                min="0"
                max="20"
                placeholder={t.formateurNotes.newGrade}
                value={corrections[note.id]?.valeur ?? ""}
                onChange={(e) =>
                  setCorrections((prev) => ({
                    ...prev,
                    [note.id]: { valeur: e.target.value, motif: prev[note.id]?.motif ?? "" },
                  }))
                }
              />
              <input
                type="text"
                placeholder={t.common.reason}
                value={corrections[note.id]?.motif ?? ""}
                onChange={(e) =>
                  setCorrections((prev) => ({
                    ...prev,
                    [note.id]: { valeur: prev[note.id]?.valeur ?? "", motif: e.target.value },
                  }))
                }
              />
              <button
                type="button"
                disabled={corrigerNote.isPending}
                onClick={() => handleCorriger(note.id)}
              >
                {t.formateurNotes.correctGrade}
              </button>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
