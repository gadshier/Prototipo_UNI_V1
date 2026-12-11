import { describe, expect, it } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
  it("conserva tamaño y color propios a la vez", () => {
    expect(cn("text-nota", "text-ambar-texto")).toBe("text-nota text-ambar-texto");
  });

  it("resuelve conflictos entre tamaños propios", () => {
    expect(cn("text-nota", "text-cifra")).toBe("text-cifra");
  });

  it("conserva radio y sombra propios", () => {
    expect(cn("rounded-tarjeta shadow-1", "border")).toBe("rounded-tarjeta shadow-1 border");
  });
});
