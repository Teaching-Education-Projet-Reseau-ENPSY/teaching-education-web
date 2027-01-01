"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { evaluationApi, type EvaluationApiContext } from "./api";
import type {
  CorrigerDepotRequete,
  CorrigerNoteRequete,
  CreerReglementNotesRequete,
  SaisirNoteRequete,
  SoumettreDepotRequete,
} from "./types";

export const evaluationKeys = {
  all: ["evaluation"] as const,
  devoirs: (institutionId: string) => [...evaluationKeys.all, "devoirs", institutionId] as const,
  depots: (institutionId: string, devoirId: string) =>
    [...evaluationKeys.all, "depots", institutionId, devoirId] as const,
  evaluations: (institutionId: string) =>
    [...evaluationKeys.all, "evaluations", institutionId] as const,
  notes: (institutionId: string, evaluationId: string) =>
    [...evaluationKeys.all, "notes", institutionId, evaluationId] as const,
  mesResultats: (institutionId: string, semestreId?: string) =>
    [...evaluationKeys.all, "mes-resultats", institutionId, semestreId ?? "all"] as const,
  bulletins: (institutionId: string, semestreId?: string) =>
    [...evaluationKeys.all, "bulletins", institutionId, semestreId ?? "all"] as const,
  reglements: (institutionId: string, programmeVersionId: string) =>
    [...evaluationKeys.all, "reglements", institutionId, programmeVersionId] as const,
};

export function useDevoirs(ctx: EvaluationApiContext) {
  return useQuery({
    queryKey: evaluationKeys.devoirs(ctx.institutionId),
    queryFn: () => evaluationApi.listerDevoirs(ctx),
    enabled: Boolean(ctx.accessToken && ctx.institutionId),
  });
}

export function useDepots(ctx: EvaluationApiContext, devoirId: string) {
  return useQuery({
    queryKey: evaluationKeys.depots(ctx.institutionId, devoirId),
    queryFn: () => evaluationApi.listerDepots(ctx, devoirId),
    enabled: Boolean(ctx.accessToken && ctx.institutionId && devoirId),
  });
}

export function useSoumettreDepot(ctx: EvaluationApiContext, devoirId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: SoumettreDepotRequete) => evaluationApi.soumettreDepot(ctx, devoirId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: evaluationKeys.depots(ctx.institutionId, devoirId) });
    },
  });
}

export function useCorrigerDepot(ctx: EvaluationApiContext, devoirId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ depotId, body }: { depotId: string; body: CorrigerDepotRequete }) =>
      evaluationApi.corrigerDepot(ctx, devoirId, depotId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: evaluationKeys.depots(ctx.institutionId, devoirId) });
    },
  });
}

export function useEvaluations(ctx: EvaluationApiContext) {
  return useQuery({
    queryKey: evaluationKeys.evaluations(ctx.institutionId),
    queryFn: () => evaluationApi.listerEvaluations(ctx),
    enabled: Boolean(ctx.accessToken && ctx.institutionId),
  });
}

export function useNotesEvaluation(ctx: EvaluationApiContext, evaluationId: string) {
  return useQuery({
    queryKey: evaluationKeys.notes(ctx.institutionId, evaluationId),
    queryFn: () => evaluationApi.listerNotesEvaluation(ctx, evaluationId),
    enabled: Boolean(ctx.accessToken && ctx.institutionId && evaluationId),
  });
}

export function useSaisirNote(ctx: EvaluationApiContext, evaluationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: SaisirNoteRequete) => evaluationApi.saisirNote(ctx, evaluationId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: evaluationKeys.notes(ctx.institutionId, evaluationId) });
    },
  });
}

export function usePublierNotes(ctx: EvaluationApiContext, evaluationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => evaluationApi.publierNotes(ctx, evaluationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: evaluationKeys.notes(ctx.institutionId, evaluationId) });
    },
  });
}

export function useCorrigerNote(ctx: EvaluationApiContext, evaluationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ noteId, body }: { noteId: string; body: CorrigerNoteRequete }) =>
      evaluationApi.corrigerNote(ctx, noteId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: evaluationKeys.notes(ctx.institutionId, evaluationId) });
    },
  });
}

export function useMesResultats(ctx: EvaluationApiContext, semestreId?: string) {
  return useQuery({
    queryKey: evaluationKeys.mesResultats(ctx.institutionId, semestreId),
    queryFn: () => evaluationApi.mesResultats(ctx, semestreId),
    enabled: Boolean(ctx.accessToken && ctx.institutionId),
  });
}

export function useBulletins(ctx: EvaluationApiContext, semestreId?: string) {
  return useQuery({
    queryKey: evaluationKeys.bulletins(ctx.institutionId, semestreId),
    queryFn: () => evaluationApi.listerBulletins(ctx, semestreId),
    enabled: Boolean(ctx.accessToken && ctx.institutionId),
  });
}

export function useReglements(ctx: EvaluationApiContext, programmeVersionId: string) {
  return useQuery({
    queryKey: evaluationKeys.reglements(ctx.institutionId, programmeVersionId),
    queryFn: () => evaluationApi.listerReglements(ctx, programmeVersionId),
    enabled: Boolean(ctx.accessToken && ctx.institutionId && programmeVersionId),
  });
}

export function useCreerReglement(ctx: EvaluationApiContext, programmeVersionId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreerReglementNotesRequete) => evaluationApi.creerReglement(ctx, body),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: evaluationKeys.reglements(ctx.institutionId, programmeVersionId),
      });
    },
  });
}
