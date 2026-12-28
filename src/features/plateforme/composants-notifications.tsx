"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, BellOff, Check, Loader2, Mail, MailX } from "lucide-react";
import Link from "next/link";
import { Switch } from "@/components/ui/switch";
import { useTraduction } from "@/i18n/client";
import {
  compterNonLues,
  marquerLueClient,
  mesNotificationsClient,
  mettreAJourPreferenceClient,
  preferencesClient,
} from "./api-plateforme-client";
import type { Notification, ModeleNotification, PreferenceNotification } from "./types-plateforme";

// ------------------------------------------------------------------ Cloche de notifications

/**
 * Cloche avec badge de non-lues. S'auto-rafraîchit toutes les 60 s.
 * Fallback polling (60 s) si le temps-réel est indisponible ou déconnecté.
 */
export function ClocheNotifications() {
  const { t } = useTraduction();
  const p = t.plateforme.notifications;
  const [nonLues, setNonLues] = useState<number | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const charger = useCallback(async () => {
    controllerRef.current?.abort();
    controllerRef.current = new AbortController();
    try {
      const n = await compterNonLues(controllerRef.current.signal);
      setNonLues(n);
    } catch {
      // Silencieux : l'API peut être indisponible au démarrage
    }
  }, []);

  // Connexion temps réel : rafraîchit le compteur à chaque message reçu.
  // useConnexionTempsReel gère la reconnexion automatique ; le polling de 60 s
  // ci-dessous reste le fallback quand le WS est indisponible ou déconnecté.
  useConnexionTempsReel(charger);

  useEffect(() => {
    charger();
    const id = setInterval(charger, 60_000);
    return () => {
      clearInterval(id);
      controllerRef.current?.abort();
    };
  }, [charger]);

  return (
    <Link
      href="/notifications"
      aria-label={
        nonLues ? p.clocheLabelAvec(nonLues) : p.clocheLabel
      }
      className="relative flex size-9 items-center justify-center rounded-full hover:bg-on-indigo/15 dark:hover:bg-ink/10"
    >
      <Bell className="size-5" aria-hidden />
      {nonLues !== null && nonLues > 0 && (
        <span
          aria-hidden
          className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-hibiscus text-[0.6rem] font-bold text-white"
        >
          {nonLues > 9 ? "9+" : nonLues}
        </span>
      )}
    </Link>
  );
}

// ------------------------------------------------------------------ Liste de notifications

type PropsListe = {
  initialNotifications?: Notification[];
};

export function ListeNotifications({ initialNotifications = [] }: PropsListe) {
  const { t, langue } = useTraduction();
  const p = t.plateforme.notifications;
  const avecInit = initialNotifications.length > 0;
  const [notifications, setNotifications] = useState<Notification[]>(initialNotifications);
  const [chargement, setChargement] = useState(!avecInit);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (avecInit) return;
    const ctrl = new AbortController();
    mesNotificationsClient(0, 50, ctrl.signal)
      .then((res) => setNotifications(res.elements))
      .catch((e) => {
        if (e instanceof Error && e.name === "AbortError") return;
        setErreur(t.commun.erreurInattendue);
      })
      .finally(() => setChargement(false));
    return () => ctrl.abort();
  }, [avecInit, t.commun.erreurInattendue]);

  const basculerLecture = useCallback(
    async (n: Notification) => {
      if (enCours.has(n.id)) return;
      setEnCours((s) => new Set(s).add(n.id));
      try {
        const updated = await marquerLueClient(n.id);
        setNotifications((prev) =>
          prev.map((x) => (x.id === updated.id ? updated : x))
        );
      } catch {
        // laisser l'état inchangé
      } finally {
        setEnCours((s) => {
          const next = new Set(s);
          next.delete(n.id);
          return next;
        });
      }
    },
    [enCours]
  );

  if (chargement)
    return (
      <div className="flex items-center gap-2 text-ink-2">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        {t.commun.chargement}
      </div>
    );
  if (erreur) return <p role="alert" className="text-sm text-hibiscus">{erreur}</p>;
  if (notifications.length === 0)
    return (
      <div className="flex flex-col items-center gap-3 rounded-[var(--radius-sheet)] border border-dashed border-line px-6 py-10 text-center">
        <BellOff className="size-8 text-ink-2" aria-hidden />
        <p className="font-heading text-lg font-semibold">{p.aucune}</p>
        <p className="max-w-md text-sm text-ink-2">{p.aucuneDetail}</p>
      </div>
    );

  return (
    <ul className="divide-y divide-line" role="list" aria-label={p.boite}>
      {notifications.map((n) => (
        <li key={n.id} className={`flex items-start gap-4 py-4 ${n.lue ? "opacity-60" : ""}`}>
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo/10">
            <Bell className="size-4 text-indigo" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <p className={`text-sm font-medium ${!n.lue ? "font-semibold" : ""}`}>{n.titre}</p>
            {n.corps && <p className="mt-0.5 text-sm text-ink-2">{n.corps}</p>}
            <p className="mt-1 text-xs text-ink-2">{formatDate(n.creeLe, langue)}</p>
          </div>
          <button
            onClick={() => basculerLecture(n)}
            disabled={enCours.has(n.id)}
            aria-label={n.lue ? p.marquerNonLue : p.marquerLue}
            className="shrink-0 rounded p-1 text-ink-2 hover:bg-surface hover:text-indigo disabled:opacity-50"
          >
            {enCours.has(n.id) ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : n.lue ? (
              <MailX className="size-4" aria-hidden />
            ) : (
              <Check className="size-4" aria-hidden />
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

function formatDate(iso: string, langue: string) {
  const locale = langue === "en" ? "en-GB" : "fr-FR";
  return new Date(iso).toLocaleString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ------------------------------------------------------------------ Préférences de notification

const TOUS_LES_MODELES: ModeleNotification[] = [
  "INVITATION_MEMBRE",
  "RESSOURCE_DISPONIBLE",
  "PAIEMENT_CONFIRME",
  "NOTE_PUBLIEE",
  "INSTITUTION_VERIFIEE",
  "FICHIER_REFUSE",
  "SUPPORT_PLATEFORME",
  "ABONNEMENT_ECHEANCE",
];

export function PreferencesNotification({
  initialPreferences = [],
}: {
  initialPreferences?: PreferenceNotification[];
}) {
  const { t } = useTraduction();
  const p = t.plateforme.preferences;
  const [prefs, setPrefs] = useState<Map<string, boolean>>(
    () => new Map(initialPreferences.map((pr) => [pr.modele, pr.emailActif]))
  );
  const [chargement, setChargement] = useState(initialPreferences.length === 0);
  const [enCours, setEnCours] = useState<Set<string>>(new Set());
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    if (initialPreferences.length > 0) return;
    const ctrl = new AbortController();
    preferencesClient(ctrl.signal)
      .then((res) => {
        setPrefs(new Map(res.map((pr) => [pr.modele, pr.emailActif])));
      })
      .catch((e) => {
        if (e instanceof Error && e.name === "AbortError") return;
        setErreur(t.commun.erreurInattendue);
      })
      .finally(() => setChargement(false));
    return () => ctrl.abort();
  }, [initialPreferences.length, t.commun.erreurInattendue]);

  const basculer = useCallback(
    async (modele: string, emailActif: boolean) => {
      if (enCours.has(modele)) return;
      setEnCours((s) => new Set(s).add(modele));
      try {
        await mettreAJourPreferenceClient(modele, emailActif);
        setPrefs((prev) => {
          const next = new Map(prev);
          next.set(modele, emailActif);
          return next;
        });
      } catch {
        // garder l'état précédent
      } finally {
        setEnCours((s) => {
          const next = new Set(s);
          next.delete(modele);
          return next;
        });
      }
    },
    [enCours]
  );

  if (chargement)
    return (
      <div className="flex items-center gap-2 text-ink-2">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        {t.commun.chargement}
      </div>
    );
  if (erreur) return <p role="alert" className="text-sm text-hibiscus">{erreur}</p>;

  return (
    <div className="space-y-3">
      {TOUS_LES_MODELES.map((modele) => {
        const actif = prefs.get(modele) ?? true;
        const busy = enCours.has(modele);
        const libelle = p.modeles[modele] ?? modele;
        return (
          <div key={modele} className="flex items-center justify-between gap-4 rounded-[var(--radius)] border border-line bg-surface px-4 py-3">
            <div className="flex items-center gap-2 text-sm">
              {actif ? (
                <Mail className="size-4 text-indigo" aria-hidden />
              ) : (
                <MailX className="size-4 text-ink-2" aria-hidden />
              )}
              <span className={actif ? "" : "text-ink-2"}>{libelle}</span>
            </div>
            <Switch
              checked={actif}
              onCheckedChange={(val) => basculer(modele, val)}
              disabled={busy}
              aria-label={actif ? p.desactiverEmail(libelle) : p.activerEmail(libelle)}
            />
          </div>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------ Cloche temps réel (hook)

export type ConnexionTempsReel = {
  connecte: boolean;
};

/**
 * Hook de connexion WebSocket temps réel pour les notifications.
 * Récupère un ticket via notre API, ouvre le WS Kernel, puis invoque `onMessage`
 * à la réception de chaque événement. Se reconnecte automatiquement après une
 * déconnexion. Polling de secours (toutes les 60 s) déjà géré par ClocheNotifications.
 */
export function useConnexionTempsReel(
  onMessage: () => void
): ConnexionTempsReel {
  const [connecte, setConnecte] = useState(false);
  // Stable ref to avoid re-running the effect when onMessage changes identity.
  const cbRef = useRef(onMessage);
  const wsRef = useRef<WebSocket | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    cbRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    let alive = true;

    function planifierReconnexion() {
      if (!alive) return;
      timerRef.current = setTimeout(() => {
        if (alive) connecter();
      }, 15_000);
    }

    function connecter() {
      if (!alive) return;
      if (wsRef.current?.readyState === WebSocket.OPEN) return;

      fetch("/api/te/plateforme/notifications/ticket-temps-reel", {
        method: "POST",
        headers: { Accept: "application/json" },
      })
        .then((res) => {
          if (!res.ok || !alive) return;
          return res.json() as Promise<{ webSocketUrl: string }>;
        })
        .then((data) => {
          if (!data || !alive) return;
          const ws = new WebSocket(data.webSocketUrl);
          wsRef.current = ws;
          ws.onopen = () => { if (alive) setConnecte(true); };
          ws.onmessage = () => { if (alive) cbRef.current(); };
          ws.onclose = () => {
            if (alive) setConnecte(false);
            planifierReconnexion();
          };
          ws.onerror = () => ws.close();
        })
        .catch(() => {
          // Fallback : le polling toutes les 60 s de ClocheNotifications prend le relais.
        });
    }

    connecter();

    return () => {
      alive = false;
      wsRef.current?.close();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { connecte };
}
