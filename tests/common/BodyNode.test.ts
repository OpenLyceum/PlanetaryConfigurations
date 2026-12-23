import { Vector2 } from "scenerystack/dot";
import { describe, expect, it } from "vitest";
import { bodyScaleForOrbit, startRotation } from "../../src/common/view/BodyNode.js";
import { OBSERVER_RADIUS, SUN_RADIUS } from "../../src/PlanetaryConfigurationsConstants.js";

const CENTER = new Vector2(200, 200);

describe("startRotation", () => {
  it("does not turn a body grabbed off-centre until the pointer turns", () => {
    const body = new Vector2(300, 200);
    const angleFor = startRotation(new Vector2(300, 205), body, CENTER);
    expect(angleFor(new Vector2(300, 205))).toBeCloseTo(0, 12);
    // Straight outward along the grabbed direction: no angular movement.
    expect(angleFor(new Vector2(320, 206))).toBeCloseTo(0, 12);
  });

  it("follows the pointer's turn, counter-clockwise positive on screen", () => {
    const angleFor = startRotation(new Vector2(300, 200), new Vector2(300, 200), CENTER);
    expect(angleFor(new Vector2(200, 100))).toBeCloseTo(Math.PI / 2, 12);
  });
});

describe("bodyScaleForOrbit", () => {
  it("keeps full size on large orbits and leaves a gap on small ones", () => {
    expect(bodyScaleForOrbit(100, SUN_RADIUS, OBSERVER_RADIUS)).toBe(1);
    for (const orbit of [6.5, 8, 17, 30]) {
      const scale = bodyScaleForOrbit(orbit, SUN_RADIUS, OBSERVER_RADIUS);
      expect(scale).toBeLessThan(1);
      expect(scale * (SUN_RADIUS + OBSERVER_RADIUS)).toBeLessThan(orbit);
    }
  });
});
