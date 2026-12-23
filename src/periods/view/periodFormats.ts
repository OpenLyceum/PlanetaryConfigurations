/**
 * periodFormats.ts
 *
 * How the calculator shows the period the student entered. Every digit the keypad accepts is
 * shown, so working through the displayed formula by hand gives the displayed result.
 */

import { fixedUpTo } from "../../common/view/viewUtils.js";
import { PERIOD_CALCULATOR_PANEL_SETTINGS } from "../../PlanetaryConfigurationsConstants.js";
import { TimeUnit } from "../model/PeriodsModel.js";

/** The entered period in the unit it was entered in. */
export function formatInput(value: number, unit: TimeUnit): string {
  const minDecimals =
    unit === TimeUnit.YEARS
      ? PERIOD_CALCULATOR_PANEL_SETTINGS.INPUT_MIN_DECIMALS_YEARS
      : PERIOD_CALCULATOR_PANEL_SETTINGS.INPUT_MIN_DECIMALS_DAYS;
  return fixedUpTo(value, minDecimals, PERIOD_CALCULATOR_PANEL_SETTINGS.INPUT_MAX_DECIMALS);
}

/** The entered period in years, with extra digits when it was converted from days. */
export function formatInputYears(years: number): string {
  return fixedUpTo(
    years,
    PERIOD_CALCULATOR_PANEL_SETTINGS.INPUT_MIN_DECIMALS_YEARS,
    PERIOD_CALCULATOR_PANEL_SETTINGS.CONVERTED_INPUT_MAX_DECIMALS,
  );
}
