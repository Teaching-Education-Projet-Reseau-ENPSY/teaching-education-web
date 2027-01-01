"use client";

import { useState } from "react";
import { evaluationFr } from "@/i18n/fr/evaluation";
import { evaluationApi, type EvaluationApiContext } from "../api";
import { useBulletins, useMesResultats } from "../hooks";

interface Props {
  ctx: EvaluationApiContext;
}

export function NotesEtudiantView({ ctx }: Props) {
  const t = evaluationFr;
  const { data: resultats, isLoading, error } = useMesResultats(ctx);
  const { data: bulletins } = useBulletins(ctx);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleDownloadBulletin = async (bulletinId: string) => {
    setDownloadError(null);
    try {
      const lien = await evaluationApi.lienPdfBulletin(ctx, bulletinId);
      window.open(lien.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : t.common.error);
    }
  };

  return (
    <section className="shell">
      <h1>{t.notes.title}</h1>
      <p>{t.notes.subtitle}</p>

      {isLoading && <p>{t.common.loading}</p>}
      {error && <p>{error.message}</p>}
      {downloadError && <p>{downloadError}</p>}

      {!isLoading && !resultats?.length && <p>{t.common.noData}</p>}

      {resultats?.map((res) => {
        const bulletin = bulletins?.find((b) => b.semestreId === res.semestreId);
        return (
          <div key={res.id} className="card">
            <p>
              <strong>{t.notes.generalAverage}:</strong>{" "}
              {res.moyenneGenerale !== null && res.moyenneGenerale !== undefined
                ? res.moyenneGenerale.toFixed(2)
                : "-"}
              /20
            </p>
            <p>
              <strong>{t.notes.credits}:</strong> {res.creditsObtenus} / {res.creditsTotaux}
            </p>
            <p>
              <strong>{t.notes.decision}:</strong> {res.decision}
            </p>

            {bulletin ? (
              <button type="button" onClick={() => handleDownloadBulletin(bulletin.id)}>
                {t.notes.bulletinPdf}
              </button>
            ) : (
              <p>{t.notes.noBulletin}</p>
            )}

            {res.ues.map((ue) => (
              <div key={ue.ueId}>
                <h4>
                  {t.notes.ue}: {ue.code} — {ue.nom} ({ue.credits} cr.)
                </h4>
                <ul>
                  {ue.matieres.map((m) => (
                    <li key={m.matiereId}>
                      {m.code} {m.nom} ({t.notes.coef} {m.coefficient}):{" "}
                      {m.moyenne !== null && m.moyenne !== undefined ? m.moyenne.toFixed(2) : "-"}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        );
      })}
    </section>
  );
}
