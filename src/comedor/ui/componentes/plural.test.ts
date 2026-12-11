import { describe, expect, it } from "vitest";
import { plural } from "./plural";

describe("plural", () => {
  it("usa el singular con 1 y con −1", () => {
    expect(plural(1, "ración", "raciones")).toBe("1 ración");
    expect(plural(-1, "ración", "raciones")).toBe("-1 ración");
    expect(plural(0, "ración", "raciones")).toBe("0 raciones");
    expect(plural(2, "registro", "registros")).toBe("2 registros");
    expect(plural(-2, "ración", "raciones")).toBe("-2 raciones");
  });
});
