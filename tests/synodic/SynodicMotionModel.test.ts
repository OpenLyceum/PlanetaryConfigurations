import { TimeSpeed } from "scenerystack/scenery-phet";
import { describe, expect, it } from "vitest";
import { ConfigurationEvent } from "../../src/common/model/ConfigurationEvent.js";
import { mod2pi, wrapPi, yearsToDays } from "../../src/common/model/orbitalMath.js";
import { PlanetChoice } from "../../src/common/model/PlanetChoice.js";
import { SynodicMotionModel } from "../../src/synodic/model/SynodicMotionModel.js";
import { propertyValues, toggleAll } from "../helpers/modelState.js";

/** Plays until playback pauses (at an enabled event), returning the counter in days. */
function playUntilPause(model: SynodicMotionModel, maxSeconds = 600): number {
  model.isPlayingProperty.value = true;
  for (let i = 0; i < maxSeconds * 60 && model.isPlayingProperty.value; i++) {
    model.step(1 / 60);
  }
  return yearsToDays(model.elapsedProperty.value);
}

/** Jumps forward until `event` is the current configuration. */
function jumpTo(model: SynodicMotionModel, event: ConfigurationEvent): void {
  for (let i = 0; i < 20; i++) {
    model.jumpToNextEvent();
    if (model.currentEventProperty.value === event) {
      return;
    }
  }
  throw new Error(`never reached ${event.key}`);
}

describe("SynodicMotionModel", () => {
  it("starts with Earth observing Mars at t = 0", () => {
    const model = new SynodicMotionModel();
    expect(model.observerChoiceProperty.value).toBe(PlanetChoice.EARTH);
    expect(model.targetChoiceProperty.value).toBe(PlanetChoice.MARS);
    expect(model.timeProperty.value).toBe(0);
  });

  it("measures Mercury's synodic period with Pause at configurations (Q4)", () => {
    const model = new SynodicMotionModel();
    model.targetChoiceProperty.value = PlanetChoice.MERCURY;
    jumpTo(model, ConfigurationEvent.SUPERIOR_CONJUNCTION);
    model.zeroCounter();
    model.pauseAtConfigurationsProperty.value = true;
    let days = 0;
    for (let i = 0; i < 4; i++) {
      days = playUntilPause(model);
    }
    expect(model.currentEventProperty.value).toBe(ConfigurationEvent.SUPERIOR_CONJUNCTION);
    expect(days).toBeCloseTo(115.8, 0);
  });

  it("measures Venus's synodic period between two greatest eastern elongations (Q6)", () => {
    const model = new SynodicMotionModel();
    model.targetChoiceProperty.value = PlanetChoice.VENUS;
    jumpTo(model, ConfigurationEvent.GREATEST_ELONGATION_EAST);
    expect((model.elongationProperty.value * 180) / Math.PI).toBeCloseTo(46.3, 1);
    model.zeroCounter();
    jumpTo(model, ConfigurationEvent.GREATEST_ELONGATION_EAST);
    expect(yearsToDays(model.elapsedProperty.value)).toBeCloseTo(582.9, 0);
  });

  it("gives Earth seen from Mars the same synodic period as Mars seen from Earth (Q12)", () => {
    const model = new SynodicMotionModel();
    model.observerChoiceProperty.value = PlanetChoice.MARS; // swaps: target becomes Earth
    expect(model.targetChoiceProperty.value).toBe(PlanetChoice.EARTH);
    jumpTo(model, ConfigurationEvent.SUPERIOR_CONJUNCTION);
    model.zeroCounter();
    jumpTo(model, ConfigurationEvent.SUPERIOR_CONJUNCTION);
    expect(yearsToDays(model.elapsedProperty.value)).toBeCloseTo(779.7, 0);
  });

  it("returns the Sun to the same zodiac place in Mars's sky after one Martian year (Q14)", () => {
    const model = new SynodicMotionModel();
    model.observerChoiceProperty.value = PlanetChoice.MARS;
    model.zeroCounter();
    const start = model.referenceSunLongitudeProperty.value ?? 0;
    // Step day by day until the Sun comes back to the reference longitude.
    let previous = 0;
    for (let day = 1; day < 800; day++) {
      model.stepForward();
      const offset = mod2pi(model.sunApparentLongitudeProperty.value - start);
      if (day > 30 && offset < previous) {
        break;
      }
      previous = offset;
    }
    expect(yearsToDays(model.elapsedProperty.value)).toBeCloseTo(687, -1);
  });

  it("returns Mars to the same zodiac place 711 d after conjunction (Q15: neither period)", () => {
    const model = new SynodicMotionModel();
    jumpTo(model, ConfigurationEvent.CONJUNCTION);
    model.zeroCounter();
    const start = model.targetApparentLongitudeProperty.value;
    let crossings = 0;
    let previous = 0;
    for (let day = 1; day < 1000; day++) {
      model.stepForward();
      const offset = wrapPi(model.targetApparentLongitudeProperty.value - start);
      if (day > 30 && previous < 0 && offset >= 0) {
        crossings++;
        break;
      }
      previous = offset;
    }
    expect(crossings).toBe(1);
    expect(yearsToDays(model.elapsedProperty.value)).toBeCloseTo(711, -1);
  });

  it("pauses at the start of Mars's retrograde loop and flags retrograde motion (Q16)", () => {
    const model = new SynodicMotionModel();
    jumpTo(model, ConfigurationEvent.CONJUNCTION);
    model.zeroCounter();
    model.pauseAtStationaryProperty.value = true;
    expect(playUntilPause(model)).toBeCloseTo(353.5, 0);
    expect(model.isRetrogradeProperty.value).toBe(false);
    model.stepForward();
    expect(model.isRetrogradeProperty.value).toBe(true);
    model.counterStartProperty.value = model.timeProperty.value - 1 / 365.25;
    expect(playUntilPause(model)).toBeCloseTo(72.7, 0);
  });

  it("moves time when a planet is dragged, and snaps to a nearby configuration", () => {
    const model = new SynodicMotionModel();
    jumpTo(model, ConfigurationEvent.OPPOSITION);
    const opposition = model.timeProperty.value;
    model.snapProperty.value = false;
    model.dragPlanetTo("target", model.targetLongitudeProperty.value + 0.05);
    expect(model.timeProperty.value).toBeGreaterThan(opposition);
    model.snapProperty.value = true;
    model.dragPlanetTo("observer", model.observerLongitudeProperty.value - 0.02);
    expect(model.timeProperty.value).toBeCloseTo(opposition, 10);
  });

  it("keeps the planets in place when the hypothetical orbit changes mid-run (Q7)", () => {
    for (const role of ["observer", "target"] as const) {
      const model = new SynodicMotionModel();
      model[`${role}ChoiceProperty`].value = PlanetChoice.HYPOTHETICAL;
      const other = role === "observer" ? model.targetChoiceProperty : model.observerChoiceProperty;
      other.value = PlanetChoice.EARTH;
      model.hypotheticalAProperty.value = 0.5;
      model.timeProperty.value = 2;
      jumpTo(model, role === "observer" ? ConfigurationEvent.CONJUNCTION : ConfigurationEvent.SUPERIOR_CONJUNCTION);
      model.zeroCounter();
      const event = model.currentEventProperty.value;
      const observerLongitude = model.observerLongitudeProperty.value;
      const targetLongitude = model.targetLongitudeProperty.value;
      const time = model.timeProperty.value;
      for (const a of [0.51, 0.7, 3, 0.5]) {
        model.hypotheticalAProperty.value = a;
        expect(wrapPi(model.observerLongitudeProperty.value - observerLongitude)).toBeCloseTo(0, 9);
        expect(wrapPi(model.targetLongitudeProperty.value - targetLongitude)).toBeCloseTo(0, 9);
        expect(model.timeProperty.value).toBe(time);
      }
      expect(model.currentEventProperty.value).toBe(event);
    }
  });

  it("moves with the new period after the hypothetical orbit changes", () => {
    const model = new SynodicMotionModel();
    model.targetChoiceProperty.value = PlanetChoice.HYPOTHETICAL;
    model.timeProperty.value = 3;
    model.hypotheticalAProperty.value = 4; // P = 8 yr
    const start = model.targetLongitudeProperty.value;
    model.timeProperty.value += 2;
    expect(wrapPi(model.targetLongitudeProperty.value - start)).toBeCloseTo(Math.PI / 2, 9);
  });

  it("restarts the counter and clears the ticks whenever the pair changes", () => {
    const changes: ((model: SynodicMotionModel) => void)[] = [
      (model) => {
        model.targetChoiceProperty.value = PlanetChoice.SATURN;
      },
      (model) => {
        model.observerChoiceProperty.value = PlanetChoice.VENUS;
      },
      (model) => {
        model.hypotheticalAProperty.value = 5;
      },
    ];
    for (const change of changes) {
      const model = new SynodicMotionModel();
      model.targetChoiceProperty.value = PlanetChoice.HYPOTHETICAL;
      model.zeroCounter();
      model.timeProperty.value = 7;
      expect(model.elapsedProperty.value).toBe(7);
      change(model);
      expect(model.elapsedProperty.value).toBe(0);
      expect(model.referenceSunLongitudeProperty.value).toBeNull();
      expect(model.referenceTargetLongitudeProperty.value).toBeNull();
    }
  });

  it("uses exactly the hypothetical radius it shows, near every real planet", () => {
    for (const planet of PlanetChoice.REAL_PLANETS) {
      const model = new SynodicMotionModel();
      model.targetChoiceProperty.value = PlanetChoice.HYPOTHETICAL;
      model.observerChoiceProperty.value = planet;
      const real = planet.axis(0);
      for (let step = -10; step <= 10; step++) {
        model.hypotheticalAProperty.value = Math.round((real + step / 100) * 100) / 100;
        const shown = model.hypotheticalAProperty.value;
        expect(model.pairProperty.value.aTarget).toBe(shown);
        expect(Math.abs(shown - real)).toBeGreaterThanOrEqual(0.02 - 1e-9);
        // The control shows two decimals, so the radius must have no more than that.
        expect(shown).toBeCloseTo(Math.round(shown * 100) / 100, 12);
      }
    }
  });

  it("moves the hypothetical orbit clear when the other planet changes", () => {
    const model = new SynodicMotionModel();
    model.targetChoiceProperty.value = PlanetChoice.HYPOTHETICAL;
    model.observerChoiceProperty.value = PlanetChoice.MARS;
    model.hypotheticalAProperty.value = 1;
    expect(model.hypotheticalAProperty.value).toBe(1);
    model.observerChoiceProperty.value = PlanetChoice.EARTH;
    expect(model.hypotheticalAProperty.value).toBe(1.02);
    expect(model.pairProperty.value.aTarget).toBe(1.02);
  });

  it("emits when a jump lands on an event", () => {
    const model = new SynodicMotionModel();
    const seen: ConfigurationEvent[] = [];
    model.eventReachedEmitter.addListener((event) => seen.push(event));
    model.jumpToNextEvent();
    model.jumpToPreviousEvent();
    expect(seen.length).toBe(2);
    expect(seen[1]).toBe(model.currentEventProperty.value);
  });

  it("emits when playback pauses at an event", () => {
    const model = new SynodicMotionModel();
    const seen: ConfigurationEvent[] = [];
    model.eventReachedEmitter.addListener((event) => seen.push(event));
    model.pauseAtConfigurationsProperty.value = true;
    playUntilPause(model);
    expect(seen.length).toBe(1);
  });

  it("resets everything", () => {
    const model = new SynodicMotionModel();
    const initial = propertyValues(model);
    model.targetChoiceProperty.value = PlanetChoice.HYPOTHETICAL;
    model.observerChoiceProperty.value = PlanetChoice.SATURN;
    model.jumpToNextEvent();
    model.hypotheticalAProperty.value = 7;
    model.zeroCounter();
    model.stepForward();
    model.isPlayingProperty.value = true;
    model.timeSpeedProperty.value = TimeSpeed.FAST;
    toggleAll(model);
    model.reset();
    expect(propertyValues(model)).toEqual(initial);
  });
});
