import { afterEach, describe, expect, it } from "vitest";
import { dateSelon, estDateSeule } from "@/lib/format";

const TZ = process.env.TZ;
afterEach(() => { process.env.TZ = TZ; });

describe("dates seules (AAAA-MM-JJ)", () => {
  it("reconnues comme dates sans heure", () => {
    expect(estDateSeule("2026-12-20")).toBe(true);
    expect(estDateSeule("2026-12-20T08:00:00Z")).toBe(false);
  });
  it("ne reculent pas d'un jour dans un fuseau à l'ouest de UTC", () => {
    process.env.TZ = "America/New_York";
    expect(dateSelon("fr")("2026-12-20")).toBe("20 décembre 2026");
    expect(dateSelon("en")("2026-12-20")).toBe("20 December 2026");
  });
});
