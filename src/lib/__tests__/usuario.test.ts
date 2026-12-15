import { describe, expect, it } from "vitest";
import { DOMINIO_USUARIO, emailDeLogin, nomeDeAcesso, normalizarUsuario, REGRA_USUARIO, usuarioDoEmail } from "../usuario";

describe("nome de usuário", () => {
  it("aceita nomes simples e recusa curtos, com acento ou espaço", () => {
    for (const ok of ["maria", "maria.silva", "joao_2", "ana-paula", "abc"]) expect(REGRA_USUARIO.test(ok)).toBe(true);
    for (const ruim of ["ma", "joão", "maria silva", ".maria", "a".repeat(31), "Maria"]) {
      expect(REGRA_USUARIO.test(ruim)).toBe(false);
    }
  });

  it("normaliza espaços e maiúsculas", () => {
    expect(normalizarUsuario("  Maria.Silva ")).toBe("maria.silva");
  });

  it("login: usuário vira e-mail interno, e-mail continua e-mail", () => {
    expect(emailDeLogin(" Maria.Silva ")).toBe(`maria.silva@${DOMINIO_USUARIO}`);
    expect(emailDeLogin("Jeferson@Exemplo.com ")).toBe("jeferson@exemplo.com");
  });

  it("mostra o usuário no lugar do e-mail interno", () => {
    expect(usuarioDoEmail(`maria.silva@${DOMINIO_USUARIO}`)).toBe("maria.silva");
    expect(usuarioDoEmail("a@b.com")).toBeNull();
    expect(nomeDeAcesso(`maria@${DOMINIO_USUARIO}`)).toBe("maria");
    expect(nomeDeAcesso("a@b.com")).toBe("a@b.com");
    expect(nomeDeAcesso(null, "jose")).toBe("jose");
  });
});
