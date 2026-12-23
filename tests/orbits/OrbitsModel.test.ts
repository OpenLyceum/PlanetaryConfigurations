import { TimeSpeed } from "scenerystack/scenery-phet";
import { describe, expect, it } from "vitest";
import { yearsToDays } from "../../src/common/model/orbitalMath.js";
import { PlanetChoice } from "../../src/common/model/PlanetChoice.js";
import { OrbitScale, OrbitsModel } from "../../src/orbits/model/OrbitsModel.js";
import { propertyValues, toggleAll } from "../helpers/modelState.js";

describe("OrbitsModel", () => {
  it("advances at the chosen speed, and only while playing", () => {
    for (const [speed, days] of [
      [TimeSpeed.SLOW, 15],
      [TimeSpeed.NORMAL, 60],
      [TimeSpeed.FAST, 240],
    ] as const) {
      const model = new OrbitsModel();
      model.timeSpeedProperty.value = speed;
      model.step(1);
      expect(yearsToDays(model.timeProperty.value)).toBeCloseTo(days, 9);
      model.isPlayingProperty.value = false;
      model.step(1);
      expect(yearsToDays(model.timeProperty.value)).toBeCloseTo(days, 9);
    }
  });

  it("steps by days in both directions", () => {
    const model = new OrbitsModel();
    model.advanceDays(5);
    model.advanceDays(-10);
    expect(yearsToDays(model.timeProperty.value)).toBeCloseTo(-5, 9);
  });

  it("returns Earth to its place after a year, while Saturn has barely moved", () => {
    const model = new OrbitsModel();
    const earth = model.positionOf(PlanetChoice.EARTH);
    const saturn = model.positionOf(PlanetChoice.SATURN);
    model.timeProperty.value = 1;
    expect(model.positionOf(PlanetChoice.EARTH).distance(earth)).toBeCloseTo(0, 9);
    expect(model.positionOf(PlanetChoice.SATURN).distance(saturn)).toBeGreaterThan(1);
    expect(model.positionOf(PlanetChoice.SATURN).magnitude).toBeCloseTo(9.537, 9);
  });

  it("frames every planet at the All scale", () => {
    for (const planet of PlanetChoice.REAL_PLANETS) {
      expect(planet.axis(1)).toBeLessThan(OrbitScale.ALL.radius);
    }
  });

  it("resets everything", () => {
    const model = new OrbitsModel();
    const initial = propertyValues(model);
    toggleAll(model);
    model.scaleProperty.value = OrbitScale.ALL;
    model.timeSpeedProperty.value = TimeSpeed.SLOW;
    model.step(1);
    model.isPlayingProperty.value = false;
    model.reset();
    expect(propertyValues(model)).toEqual(initial);
  });
});
