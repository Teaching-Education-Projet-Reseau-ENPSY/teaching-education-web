import type { Langue } from "./config";
import { en } from "./en";
import { fr, type Dictionnaire } from "./fr";

export type { Dictionnaire };
export const dictionnaires: Record<Langue, Dictionnaire> = { fr, en };
