import { describe, expect, it } from "vitest";
import { PlanetType } from "../../src/common/model/PlanetType.js";
import { PeriodsModel, SolveFor, TimeUnit } from "../../src/periods/model/PeriodsModel.js";
import { formatInput, formatInputYears } from "../../src/periods/view/periodFormats.js";

describe("PeriodsModel", () => {
  it("opens on the handout's Jupiter example: S = 1.09 yr gives P ≈ 12 yr", () => {
    const model = new PeriodsModel();
    expect(model.resultYearsProperty.value).toBeCloseTo(12.11, 2);
    expect(model.calculatorPointProperty.value?.a).toBeCloseTo(5.27, 2);
  });

  it("solves an inferior planet from a synodic period in days (Q13, Mercury)", () => {
    const model = new PeriodsModel();
    model.planetTypeProperty.value = PlanetType.INFERIOR;
    model.unitProperty.value = TimeUnit.DAYS;
    model.inputProperty.value = 115.8;
    expect(model.resultYearsProperty.value).toBeCloseTo(0.2408, 3);
  });

  it("converts the input when the unit changes", () => {
    const model = new PeriodsModel();
    model.unitProperty.value = TimeUnit.DAYS;
    expect(model.inputProperty.value).toBeCloseTo(1.09 * 365.25, 8);
    expect(model.resultYearsProperty.value).toBeCloseTo(12.11, 2);
  });

  it("computes S from P", () => {
    const model = new PeriodsModel();
    model.solveForProperty.value = SolveFor.SYNODIC;
    model.inputProperty.value = 1.8814;
    expect(model.resultYearsProperty.value).toBeCloseTo(2.1345, 3);
  });

  it("reports no solution for a superior planet with S < 1 yr", () => {
    const model = new PeriodsModel();
    model.inputProperty.value = 0.8;
    expect(model.resultYearsProperty.value).toBeNull();
    expect(model.calculatorPointProperty.value).toBeNull();
  });

  it("names the condition the input breaks", () => {
    const model = new PeriodsModel();
    expect(model.noSolutionReasonProperty.value).toBeNull();
    model.inputProperty.value = 0.8;
    expect(model.noSolutionReasonProperty.value).toBe("superiorSynodic");
    model.solveForProperty.value = SolveFor.SYNODIC;
    expect(model.noSolutionReasonProperty.value).toBe("superiorSidereal");
    model.planetTypeProperty.value = PlanetType.INFERIOR;
    expect(model.noSolutionReasonProperty.value).toBeNull();
    model.inputProperty.value = 1.2;
    expect(model.noSolutionReasonProperty.value).toBe("inferiorSidereal");
    model.solveForProperty.value = SolveFor.SIDEREAL;
    expect(model.noSolutionReasonProperty.value).toBeNull();
  });

  it("shows every digit the keypad accepts", () => {
    expect(formatInput(1.09, TimeUnit.YEARS)).toBe("1.090");
    expect(formatInput(1.0925, TimeUnit.YEARS)).toBe("1.0925");
    expect(formatInput(398.5, TimeUnit.DAYS)).toBe("398.5");
    expect(formatInput(115.8775, TimeUnit.DAYS)).toBe("115.8775");
    expect(formatInputYears(1.0925)).toBe("1.0925");
    expect(formatInputYears(398.5 / 365.25)).toBe("1.091034");
  });

  it("places the hypothetical planet on the synodic curve", () => {
    const model = new PeriodsModel();
    model.markerLogAProperty.value = Math.log10(1.524);
    expect(model.markerSynodicProperty.value).toBeCloseTo(2.1345, 3);
  });

  it("resets without rescaling the input", () => {
    const model = new PeriodsModel();
    model.unitProperty.value = TimeUnit.DAYS;
    model.inputProperty.value = 500;
    model.reset();
    expect(model.unitProperty.value).toBe(TimeUnit.YEARS);
    expect(model.inputProperty.value).toBe(1.09);
  });
});
