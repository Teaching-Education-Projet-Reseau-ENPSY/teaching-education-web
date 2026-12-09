import { describe, expect, it } from "vitest";
import { accueilCampus, erreurChangementMotDePasse, erreurConnexion, erreurInscription, erreurReinitialisation, libelleCompte, suiteSure } from "@/features/comptes/regles";
import { ErreurKernel } from "@/kernel/server/kernelServeur";

const kernel = (status: number, message = "", code: string | null = null) => new ErreurKernel(status, code, message);

describe("suiteSure : redirection après connexion", () => {
  it("accepte une adresse interne", () => {
    expect(suiteSure("/campus/notes?semestre=1")).toBe("/campus/notes?semestre=1");
  });
  it.each(["//site-pirate.cm", "/\\site-pirate.cm", "https://site-pirate.cm", "campus", "", undefined, null, 42])(
    "refuse %s (redirection ouverte)", (valeur) => {
      expect(suiteSure(valeur)).toBeNull();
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
