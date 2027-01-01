"use client";

import { useState } from "react";
import { evaluationFr } from "@/i18n/fr/evaluation";
import type { EvaluationApiContext } from "../api";
import { useDepots, useDevoirs, useSoumettreDepot } from "../hooks";
import type { Devoir } from "../types";

interface Props {
  ctx: EvaluationApiContext;
}

function DevoirDepotPanel({ ctx, devoir }: { ctx: EvaluationApiContext; devoir: Devoir }) {
  const t = evaluationFr;
  const { data: depotsPage, isLoading } = useDepots(ctx, devoir.id);
  const soumettre = useSoumettreDepot(ctx, devoir.id);
  const [texte, setTexte] = useState("");
  const [fichierId, setFichierId] = useState("");

  const dernierDepot = depotsPage?.contenu.find((d) => d.estCourant) ?? depotsPage?.contenu[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!texte.trim() && !fichierId.trim()) return;
    await soumettre.mutateAsync({
      texte: texte.trim() || undefined,
      fichierId: fichierId.trim() || undefined,
    });
    setTexte("");
    setFichierId("");
  };

  return (
    <div className="card">
      <h3>{devoir.titre}</h3>
      {devoir.consignes && <p>{devoir.consignes}</p>}
      {devoir.dateLimite && (
        <p>
          <strong>{t.devoirs.deadline}:</strong> {new Date(devoir.dateLimite).toLocaleString()}
        </p>
      )}

      {isLoading ? (
        <p>{t.common.loading}</p>
      ) : dernierDepot ? (
        <div>
          <p>
            <strong>{t.devoirs.receipt}:</strong> #{dernierDepot.numeroTentative} —{" "}
            {dernierDepot.enRetard ? t.common.late : t.common.onTime} (
            {new Date(dernierDepot.soumisLe).toLocaleString()})
          </p>
          {dernierDepot.statut === "CORRIGE" && (
            <div>
              <p>
                <strong>{t.devoirs.correction}:</strong> {dernierDepot.note ?? "-"}/20
              </p>
              {dernierDepot.commentaireCorrection && <p>{dernierDepot.commentaireCorrection}</p>}
            </div>
          )}
        </div>
      ) : null}

      <form onSubmit={handleSubmit}>
        <h4>{t.devoirs.submitWork}</h4>
        <div>
          <label>
            {t.devoirs.fileIdLabel}
            <input
              type="text"
              value={fichierId}
              onChange={(e) => setFichierId(e.target.value)}
              placeholder="UUID"
            />
          </label>
        </div>
        <div>
          <textarea
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            placeholder={t.devoirs.textPlaceholder}
            rows={3}
          />
        </div>
        <button type="submit" disabled={soumettre.isPending}>
          {soumettre.isPending ? t.common.loading : t.common.submit}
        </button>
        {soumettre.isError && <p>{soumettre.error.message}</p>}
      </form>
    </div>
  );
}

export function DevoirsEtudiantView({ ctx }: Props) {
  const t = evaluationFr;
  const { data, isLoading, error } = useDevoirs(ctx);

  return (
    <section className="shell">
      <h1>{t.devoirs.title}</h1>
      <p>{t.devoirs.subtitle}</p>
      {isLoading && <p>{t.common.loading}</p>}
      {error && <p>{error.message}</p>}
      {!isLoading && !data?.contenu.length && <p>{t.common.noData}</p>}
      {data?.contenu.map((devoir) => (
        <DevoirDepotPanel key={devoir.id} ctx={ctx} devoir={devoir} />
      ))}
    </section>
  );
}
