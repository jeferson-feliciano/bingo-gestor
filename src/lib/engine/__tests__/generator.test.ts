import { describe, expect, it } from "vitest";
import { validarGrade } from "../formats";
import { gerarCartela, rngComSemente } from "../generator";

describe("gerarCartela", () => {
  it.each(["75", "90"] as const)("gera 200 cartelas válidas no formato %s", (formato) => {
    const rng = rngComSemente(42);
    for (let i = 0; i < 200; i++) {
      expect(validarGrade(formato, gerarCartela(formato, rng))).toEqual([]);
    }
  });

  it("é determinístico com a mesma semente", () => {
    expect(gerarCartela("75", rngComSemente(7))).toEqual(gerarCartela("75", rngComSemente(7)));
  });
});
