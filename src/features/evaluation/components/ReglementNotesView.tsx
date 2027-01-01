"use client";

import { useState } from "react";
import { evaluationFr } from "@/i18n/fr/evaluation";
import type { EvaluationApiContext } from "../api";
import { useCreerReglement, useReglements } from "../hooks";

interface Props {
  ctx: EvaluationApiContext;
  initialProgrammeVersionId?: string;
}

export function ReglementNotesView({ ctx, initialProgrammeVersionId = "" }: Props) {
  const t = evaluationFr;
  const [programmeVersionId, setProgrammeVersionId] = useState(initialProgrammeVersionId);
  const { data: reglementsPage, isLoading } = useReglements(ctx, programmeVersionId.trim());
  const creer = useCreerReglement(ctx, programmeVersionId.trim());

  const [notePassage, setNotePassage] = useState("10");
  const [noteEliminatoire, setNoteEliminatoire] = useState("");
  const [compensationActive, setCompensationActive] = useState(true);
  const [regleRattrapage, setRegleRattrapage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!programmeVersionId.trim()) return;
    await creer.mutateAsync({
      programmeVersionId: programmeVersionId.trim(),
      notePassage: Number(notePassage),
      noteEliminatoire: noteEliminatoire.trim() ? Number(noteEliminatoire) : null,
      compensationActive,
      regleRattrapage: regleRattrapage.trim() || undefined,
    });
  };

  return (
    <section className="shell">
      <h1>{t.reglements.title}</h1>
      <p>{t.reglements.subtitle}</p>

      <div className="card">
        <label>
          {t.reglements.programmeVersionId}
          <input
            type="text"
            value={programmeVersionId}
            onChange={(e) => setProgrammeVersionId(e.target.value)}
            placeholder="UUID"
          />
        </label>
      </div>

      {programmeVersionId.trim() && (
        <form onSubmit={handleSubmit} className="card">
          <h3>{t.reglements.createVersion}</h3>
          <div>
            <label>
              {t.reglements.passingGrade}
              <input
                type="number"
                step="0.5"
                min="0"
                max="20"
                value={notePassage}
                onChange={(e) => setNotePassage(e.target.value)}
              />
            </label>
          </div>
          <div>
            <label>
              {t.reglements.eliminatoryGrade}
              <input
                type="number"
                step="0.5"
                min="0"
                max="20"
                value={noteEliminatoire}
                onChange={(e) => setNoteEliminatoire(e.target.value)}
              />
            </label>
          </div>
          <div>
            <label>
              <input
                type="checkbox"
                checked={compensationActive}
                onChange={(e) => setCompensationActive(e.target.checked)}
              />
              {t.reglements.compensation}
            </label>
          </div>
          <div>
            <label>
              {t.reglements.retakeRule}
              <input
                type="text"
                value={regleRattrapage}
                onChange={(e) => setRegleRattrapage(e.target.value)}
              />
            </label>
          </div>
          <button type="submit" disabled={creer.isPending}>
            {t.common.save}
          </button>
        </form>
      )}

      {isLoading && programmeVersionId.trim() && <p>{t.common.loading}</p>}

      {reglementsPage?.contenu.map((reg) => (
        <div key={reg.id} className="card">
          <p>
            <strong>
              {t.reglements.version} {reg.version}
            </strong>{" "}
            — {t.reglements.passingGrade}: {reg.notePassage}/20
            {reg.noteEliminatoire !== null && reg.noteEliminatoire !== undefined
              ? ` | ${t.reglements.eliminatoryGrade}: ${reg.noteEliminatoire}/20`
              : ""}
            {` | ${t.reglements.compensation}: ${reg.compensationActive ? "Oui" : "Non"}`}
          </p>
          {reg.regleRattrapage && <p>{reg.regleRattrapage}</p>}
        </div>
      ))}
    </section>
  );
}
