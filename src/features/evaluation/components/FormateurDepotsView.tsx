"use client";

import { useState } from "react";
import { evaluationFr } from "@/i18n/fr/evaluation";
import type { EvaluationApiContext } from "../api";
import { useCorrigerDepot, useDepots, useDevoirs } from "../hooks";

interface Props {
  ctx: EvaluationApiContext;
}

export function FormateurDepotsView({ ctx }: Props) {
  const t = evaluationFr;
  const { data: devoirsPage, isLoading: loadingDevoirs } = useDevoirs(ctx);
  const [selectedDevoirId, setSelectedDevoirId] = useState("");
  const activeDevoirId = selectedDevoirId || devoirsPage?.contenu[0]?.id || "";

  const { data: depotsPage, isLoading: loadingDepots } = useDepots(ctx, activeDevoirId);
  const corriger = useCorrigerDepot(ctx, activeDevoirId);

  const [notes, setNotes] = useState<Record<string, string>>({});
  const [commentaires, setCommentaires] = useState<Record<string, string>>({});

  const handleCorriger = async (depotId: string) => {
    const rawNote = notes[depotId];
    const parsed = Number(rawNote);
    if (Number.isNaN(parsed)) return;
    await corriger.mutateAsync({
      depotId,
      body: {
        note: parsed,
        commentaire: commentaires[depotId]?.trim() || undefined,
      },
    });
  };

  return (
    <section className="shell">
      <h1>{t.formateurDepots.title}</h1>
      <p>{t.formateurDepots.subtitle}</p>

      {loadingDevoirs ? (
        <p>{t.common.loading}</p>
      ) : (
        <label>
          {t.formateurDepots.selectDevoir}
          <select
            value={activeDevoirId}
            onChange={(e) => setSelectedDevoirId(e.target.value)}
          >
            {devoirsPage?.contenu.map((d) => (
              <option key={d.id} value={d.id}>
                {d.titre} ({d.statut})
              </option>
            ))}
          </select>
        </label>
      )}

      {loadingDepots && activeDevoirId && <p>{t.common.loading}</p>}
      {!loadingDepots && activeDevoirId && !depotsPage?.contenu.length && <p>{t.common.noData}</p>}

      {depotsPage?.contenu.map((depot) => (
        <div key={depot.id} className="card">
          <p>
            <strong>{t.formateurDepots.student}:</strong> {depot.etudiantId} —{" "}
            {t.devoirs.attempt} #{depot.numeroTentative} (
            {depot.enRetard ? t.common.late : t.common.onTime})
          </p>
          {depot.texte && <p>{depot.texte}</p>}
          <p>
            <strong>{t.common.status}:</strong> {depot.statut}
            {depot.note !== null && depot.note !== undefined ? ` — ${depot.note}/20` : ""}
          </p>

          <div>
            <input
              type="number"
              step="0.25"
              min="0"
              max="20"
              placeholder={t.formateurDepots.gradeLabel}
              value={notes[depot.id] ?? (depot.note !== null && depot.note !== undefined ? String(depot.note) : "")}
              onChange={(e) => setNotes((prev) => ({ ...prev, [depot.id]: e.target.value }))}
            />
            <input
              type="text"
              placeholder={t.common.comment}
              value={commentaires[depot.id] ?? depot.commentaireCorrection ?? ""}
              onChange={(e) =>
                setCommentaires((prev) => ({ ...prev, [depot.id]: e.target.value }))
              }
            />
            <button
              type="button"
              disabled={corriger.isPending}
              onClick={() => handleCorriger(depot.id)}
            >
              {t.formateurDepots.saveCorrection}
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
