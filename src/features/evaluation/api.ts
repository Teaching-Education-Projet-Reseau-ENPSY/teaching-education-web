import type {
  Bulletin,
  CorrigerDepotRequete,
  CorrigerNoteRequete,
  CreerReglementNotesRequete,
  Depot,
  Devoir,
  Evaluation,
  HistoriqueNote,
  LienTelechargementBulletin,
  Note,
  PageReponse,
  ReglementNotes,
  ResultatSemestre,
  SaisirNoteRequete,
  SoumettreDepotRequete,
} from "./types";

export interface EvaluationApiContext {
  baseUrl?: string;
  accessToken: string;
  institutionId: string;
}

export class EvaluationApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "EvaluationApiError";
  }
}

async function apiFetch<T>(
  ctx: EvaluationApiContext,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const baseUrl = ctx.baseUrl ?? process.env.NEXT_PUBLIC_BACKEND_API_URL ?? "";
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${ctx.accessToken}`);
  headers.set("X-Institution-Id", ctx.institutionId);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${baseUrl}${path}`, { ...init, headers });
  if (!res.ok) {
    const text = await res.text();
    throw new EvaluationApiError(res.status, text || `HTTP ${res.status}`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export const evaluationApi = {
  // Devoirs & Dépôts (Étudiant & Formateur)
  listerDevoirs: (ctx: EvaluationApiContext, page = 0, taille = 20) =>
    apiFetch<PageReponse<Devoir>>(ctx, `/api/evaluation/devoirs?page=${page}&taille=${taille}`),

  listerDepots: (ctx: EvaluationApiContext, devoirId: string, page = 0, taille = 50) =>
    apiFetch<PageReponse<Depot>>(
      ctx,
      `/api/evaluation/devoirs/${devoirId}/depots?page=${page}&taille=${taille}`,
    ),

  soumettreDepot: (ctx: EvaluationApiContext, devoirId: string, body: SoumettreDepotRequete) =>
    apiFetch<Depot>(ctx, `/api/evaluation/devoirs/${devoirId}/depots`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  corrigerDepot: (
    ctx: EvaluationApiContext,
    devoirId: string,
    depotId: string,
    body: CorrigerDepotRequete,
  ) =>
    apiFetch<Depot>(ctx, `/api/evaluation/devoirs/${devoirId}/depots/${depotId}/corriger`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // Évaluations & Notes (Formateur)
  listerEvaluations: (ctx: EvaluationApiContext, page = 0, taille = 20) =>
    apiFetch<PageReponse<Evaluation>>(
      ctx,
      `/api/evaluation/evaluations?page=${page}&taille=${taille}`,
    ),

  listerNotesEvaluation: (ctx: EvaluationApiContext, evaluationId: string, page = 0, taille = 100) =>
    apiFetch<PageReponse<Note>>(
      ctx,
      `/api/evaluation/evaluations/${evaluationId}/notes?page=${page}&taille=${taille}`,
    ),

  saisirNote: (ctx: EvaluationApiContext, evaluationId: string, body: SaisirNoteRequete) =>
    apiFetch<Note>(ctx, `/api/evaluation/evaluations/${evaluationId}/notes`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  publierNotes: (ctx: EvaluationApiContext, evaluationId: string) =>
    apiFetch<void>(ctx, `/api/evaluation/evaluations/${evaluationId}/notes/publier`, {
      method: "POST",
    }),

  corrigerNote: (ctx: EvaluationApiContext, noteId: string, body: CorrigerNoteRequete) =>
    apiFetch<Note>(ctx, `/api/evaluation/notes/${noteId}/corriger`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  historiqueNote: (ctx: EvaluationApiContext, noteId: string) =>
    apiFetch<HistoriqueNote[]>(ctx, `/api/evaluation/notes/${noteId}/historique`),

  // Résultats & Bulletins (Étudiant)
  mesResultats: (ctx: EvaluationApiContext, semestreId?: string) =>
    apiFetch<ResultatSemestre[]>(
      ctx,
      semestreId
        ? `/api/evaluation/resultats/moi?semestreId=${encodeURIComponent(semestreId)}`
        : `/api/evaluation/resultats/moi`,
    ),

  listerBulletins: (ctx: EvaluationApiContext, semestreId?: string) =>
    apiFetch<Bulletin[]>(
      ctx,
      semestreId
        ? `/api/evaluation/bulletins?semestreId=${encodeURIComponent(semestreId)}`
        : `/api/evaluation/bulletins`,
    ),

  lienPdfBulletin: (ctx: EvaluationApiContext, bulletinId: string) =>
    apiFetch<LienTelechargementBulletin>(ctx, `/api/evaluation/bulletins/${bulletinId}/pdf`),

  // Règlements de notes (Administrateur)
  listerReglements: (ctx: EvaluationApiContext, programmeVersionId: string, page = 0, taille = 20) =>
    apiFetch<PageReponse<ReglementNotes>>(
      ctx,
      `/api/evaluation/reglements/programmes/${programmeVersionId}?page=${page}&taille=${taille}`,
    ),

  creerReglement: (ctx: EvaluationApiContext, body: CreerReglementNotesRequete) =>
    apiFetch<ReglementNotes>(ctx, `/api/evaluation/reglements`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
};
