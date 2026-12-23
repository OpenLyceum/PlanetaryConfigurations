import { describe, expect, it } from "vitest";
import { separateOrbit } from "../../src/common/model/orbitSeparation.js";

describe("separateOrbit", () => {
  it("leaves radii outside the band alone", () => {
    expect(separateOrbit(0.98, 0.5, 1)).toBe(0.98);
    expect(separateOrbit(1.02, 0.5, 1)).toBe(1.02);
    expect(separateOrbit(3, 0.5, 1)).toBe(3);
  });

  it("stops at the near edge, on the control's 0.01 AU grid", () => {
    expect(separateOrbit(0.99, 0.95, 1)).toBe(0.98);
    expect(separateOrbit(1.01, 1.05, 1)).toBe(1.02);
    expect(separateOrbit(1.52, 1.45, 1.524)).toBe(1.5);
    expect(separateOrbit(1.53, 1.6, 1.524)).toBe(1.55);
  });

  it("crosses the band when stepping inward from its edge", () => {
    expect(separateOrbit(0.99, 0.98, 1)).toBe(1.02);
    expect(separateOrbit(1.01, 1.02, 1)).toBe(0.98);
    expect(separateOrbit(1.51, 1.5, 1.524)).toBe(1.55);
  });

  it("takes the nearer side, outward on a tie, when the other planet moves onto the orbit", () => {
    expect(separateOrbit(0.99, 0.99, 1)).toBe(0.98);
    expect(separateOrbit(1, 1, 1)).toBe(1.02);
  });
});
