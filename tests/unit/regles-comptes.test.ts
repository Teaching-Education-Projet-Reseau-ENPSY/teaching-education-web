import { describe, expect, it } from "vitest";
import { accordInscriptionValable, accueilCampus, ecrireAccordInscription, lireAccordInscription, contexteCampus, erreurChangementMotDePasse, erreurConnexion, erreurInscription, erreurReinitialisation, libelleCompte, suiteSure } from "@/features/comptes/regles";
import { ErreurKernel } from "@/kernel/server/kernelServeur";

const kernel = (status: number, message = "", code: string | null = null) => new ErreurKernel(status, code, message);

describe("suiteSure : redirection après connexion", () => {
  it("accepte une adresse interne", () => {
    expect(suiteSure("/campus/notes?semestre=1")).toBe("/campus/notes?semestre=1");
  });
  it.each([
    "//site-pirate.cm", "/\\site-pirate.cm", "\\\\x.com", "\\x.com", "https://site-pirate.cm", "campus", "",
    // Tabulation et retour à la ligne : le navigateur les retire, « /\t/x.com » devient « //x.com ».
    "/\t/x.com", "/\n/x.com", "/\r/x.com", "/\t\t/x.com",
    // Forme encodée telle qu'elle arrive dans l'URL (avant décodage par Next).
    decodeURIComponent("/%09/x.com"), decodeURIComponent("/%0a/x.com"),
    undefined, null, 42
  ])("refuse %j (redirection ouverte)", (valeur) => {
    expect(suiteSure(valeur)).toBeNull();
  });
  it("« %09 » encore encodé reste un chemin de notre site (le navigateur ne retire que la vraie tabulation)", () => {
    expect(suiteSure("/%09/x.com")).toBe("/%09/x.com");
  });
  it("garde la requête et l'ancre d'une adresse interne", () => {
    expect(suiteSure("/campus/notes?s=1#ue2")).toBe("/campus/notes?s=1#ue2");
  });
});

describe("erreurConnexion (CU53)", () => {
  it.each([400, 401, 404])("%i : identifiants incorrects, sans dire lequel", (s) => {
    expect(erreurConnexion(kernel(s, "principal inconnu"))).toBe("identifiantsIncorrects");
  });
  it.each([423, 429])("%i : connexion bloquée (4b)", (s) => expect(erreurConnexion(kernel(s))).toBe("bloque"));
  it("403 : compte suspendu ou bloqué (4c)", () => expect(erreurConnexion(kernel(403))).toBe("refuse"));
  it("panne du Kernel ou erreur inattendue : service indisponible", () => {
    expect(erreurConnexion(kernel(503))).toBe("indisponible");
    expect(erreurConnexion(new Error("réseau"))).toBe("indisponible");
  });
});

describe("accueilCampus : page d'arrivée selon le rôle", () => {
  it("étudiant d'abord, puis formateur, puis administrateur", () => {
    expect(accueilCampus(["ADMINISTRATEUR", "ETUDIANT"])).toBe("/campus");
    expect(accueilCampus(["FORMATEUR", "ADMINISTRATEUR"])).toBe("/campus/formateur");
    expect(accueilCampus(["ADMINISTRATEUR"])).toBe("/institution");
  });
});

describe("erreurInscription (CU01)", () => {
  it("adresse déjà utilisée (4a), par statut ou par message", () => {
    expect(erreurInscription(kernel(409))).toBe("emailUtilise");
    expect(erreurInscription(kernel(400, "Email already exists"))).toBe("emailUtilise");
  });
  it("autre refus : données refusées", () => expect(erreurInscription(kernel(400, "Password too weak"))).toBe("refuse"));
  it("panne : indisponible", () => {
    expect(erreurInscription(kernel(502))).toBe("indisponible");
    expect(erreurInscription(new Error())).toBe("indisponible");
  });
});

describe("erreurReinitialisation", () => {
  it("400 sans mention du jeton : mot de passe refusé", () => expect(erreurReinitialisation(kernel(400, "Password policy"))).toBe("refuse"));
  it("jeton invalide ou expiré : lien expiré", () => {
    expect(erreurReinitialisation(kernel(400, "Invalid or expired token"))).toBe("expire");
    expect(erreurReinitialisation(kernel(401))).toBe("expire");
  });
  it("panne : indisponible", () => expect(erreurReinitialisation(kernel(500))).toBe("indisponible"));
});

describe("libelleCompte : choix du compte à réinitialiser", () => {
  it("identifiant et e-mail, sans doublon", () => {
    expect(libelleCompte({ contextId: "c", username: "ISL24-0187", email: "a@x.cm" })).toBe("ISL24-0187 · a@x.cm");
    expect(libelleCompte({ contextId: "c", username: "a@x.cm", email: "a@x.cm" })).toBe("a@x.cm");
  });
  it("à défaut, l'identifiant du contexte", () => expect(libelleCompte({ contextId: "c1", username: null })).toBe("c1"));
});

describe("erreurChangementMotDePasse (profil)", () => {
  it("mot de passe actuel refusé : par statut ou par message", () => {
    expect(erreurChangementMotDePasse(kernel(401))).toBe("actuelIncorrect");
    expect(erreurChangementMotDePasse(kernel(400, "Current password is incorrect"))).toBe("actuelIncorrect");
  });
  it("nouveau mot de passe refusé par la politique du Kernel", () => {
    expect(erreurChangementMotDePasse(kernel(400, "Password does not meet the policy"))).toBe("refuse");
  });
  it("panne : indisponible", () => {
    expect(erreurChangementMotDePasse(kernel(503))).toBe("indisponible");
    expect(erreurChangementMotDePasse(new Error())).toBe("indisponible");
  });
});

describe("contexteCampus : connexion campus avec code d'institution (RF-CPT-02)", () => {
  const contextes = [
    { contextId: "public", organizations: [] },
    { contextId: "isl", organizations: [{ organizationId: "org-isl", organizationCode: "ISL" }] },
    { contextId: "ensp", organizations: [{ organizationId: "org-ensp", organizationCode: "ENSP" }] }
  ];
  it("même e-mail dans deux institutions : le code choisit le compte", () => {
    expect(contexteCampus(contextes, "ensp")).toEqual({ contextId: "ensp", organizationId: "org-ensp" });
    expect(contexteCampus(contextes, " ISL ")).toEqual({ contextId: "isl", organizationId: "org-isl" });
  });
  it("code inconnu, vide, ou organisation sans identifiant : aucun compte", () => {
    expect(contexteCampus(contextes, "UY1")).toBeNull();
    expect(contexteCampus(contextes, "")).toBeNull();
    expect(contexteCampus([{ contextId: "x", organizations: [{ organizationCode: "ISL" }] }], "ISL")).toBeNull();
  });
  it("deux comptes pour la même institution : ambigu, refusé", () => {
    expect(contexteCampus([...contextes, { contextId: "isl-bis", organizations: [{ organizationId: "org-isl", organizationCode: "isl" }] }], "ISL")).toBeNull();
  });
});

describe("accord donné à l'inscription (contrat comptes.yaml)", () => {
  const accord = (email: string, le: string) => lireAccordInscription(ecrireAccordInscription(email, new Date(le)));
  it("vaut pour le compte qui l'a donné, après l'entrée en vigueur de la politique", () => {
    expect(accordInscriptionValable(accord("Nouveau@Exemple.cm", "2026-12-09T10:00:00Z"), "nouveau@exemple.cm", "2026-12-01")).toBe(true);
  });
  it("ordinateur partagé : ne vaut JAMAIS pour un autre compte", () => {
    expect(accordInscriptionValable(accord("a@exemple.cm", "2026-12-09T10:00:00Z"), "b@exemple.cm", "2026-12-01")).toBe(false);
    expect(accordInscriptionValable(accord("a@exemple.cm", "2026-12-09T10:00:00Z"), null, "2026-12-01")).toBe(false);
  });
  it("ne vaut pas pour une politique plus récente que l'accord", () => {
    expect(accordInscriptionValable(accord("a@exemple.cm", "2026-11-20T10:00:00Z"), "a@exemple.cm", "2026-12-01")).toBe(false);
  });
  it("cookie absent, illisible ou à l'ancien format (date seule) : aucun accord", () => {
    expect(lireAccordInscription(undefined)).toBeNull();
    expect(lireAccordInscription("pas du json")).toBeNull();
    expect(lireAccordInscription("2026-12-09T10:00:00.000Z")).toBeNull();
    expect(accordInscriptionValable(null, "a@exemple.cm", "2026-12-01")).toBe(false);
  });
});
