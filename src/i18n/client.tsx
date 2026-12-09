"use client";
import { createContext, useCallback, useContext } from "react";
import { useRouter } from "next/navigation";
import { cookieLangue, type Langue } from "./config";
import { dictionnaires, type Dictionnaire } from "./dictionnaires";

const Contexte = createContext<Langue>("fr");

/** Posé par le layout racine avec la langue lue côté serveur. */
export function LangueProvider({ langue, children }: { langue: Langue; children: React.ReactNode }) {
  return <Contexte.Provider value={langue}>{children}</Contexte.Provider>;
}

/** Textes de l'interface pour un composant client : `const { t } = useTraduction()`. */
export function useTraduction(): { t: Dictionnaire; langue: Langue; changerLangue: (l: Langue) => void } {
  const langue = useContext(Contexte);
  const router = useRouter();
  const changerLangue = useCallback((l: Langue) => {
    document.cookie = `${cookieLangue}=${l}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }, [router]);
  return { t: dictionnaires[langue], langue, changerLangue };
}
