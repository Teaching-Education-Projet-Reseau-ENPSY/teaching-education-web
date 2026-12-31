import { describe, expect, it } from "vitest";
import { adresseCompteYowyob } from "@/session/compte-yowyob";

describe("page « Mon compte » de Yowyob", () => {
  it("construite à partir de YOWAUTH_URL, sans adresse écrite en dur", () => {
    expect(adresseCompteYowyob({ YOWAUTH_URL: "https://auth-dev.yowyob.com" })).toBe("https://auth-dev.yowyob.com/compte");
    expect(adresseCompteYowyob({ YOWAUTH_URL: "https://auth-dev.yowyob.com/" })).toBe("https://auth-dev.yowyob.com/compte");
    expect(adresseCompteYowyob({ YOWAUTH_URL: "http://localhost:9103" })).toBe("http://localhost:9103/compte");
  });
  it("garde un chemin de base et retire paramètres et ancre", () => {
    expect(adresseCompteYowyob({ YOWAUTH_URL: "https://sso.exemple.cm/yowauth/?x=1#y" })).toBe("https://sso.exemple.cm/yowauth/compte");
  });
  it("sans YOWAUTH_URL valable : pas de lien", () => {
    expect(adresseCompteYowyob({})).toBeNull();
    expect(adresseCompteYowyob({ YOWAUTH_URL: "  " })).toBeNull();
    expect(adresseCompteYowyob({ YOWAUTH_URL: "pas une adresse" })).toBeNull();
    expect(adresseCompteYowyob({ YOWAUTH_URL: "javascript:alert(1)" })).toBeNull();
  });
});
