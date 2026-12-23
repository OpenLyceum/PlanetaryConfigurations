import { PERIOD_CALCULATOR_PANEL_SETTINGS } from "../../PlanetaryConfigurationsConstants.js";
/**
 * PeriodCalculatorPanel.ts
 *
 * The "Synodic Period Calculator" of Q13. The student picks an inferior or superior
 * planet and which period to compute, types the other one in years or days, and sees
 * the formula, the numbers substituted into it, and the result. Each new result is announced
 * to screen readers.
 */

import { DerivedProperty, PatternStringProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import type { Node } from "scenerystack/scenery";
import { RichText, Text, VBox } from "scenerystack/scenery";
import type { KeypadDialog } from "scenerystack/sim";
import { RectangularPushButton } from "scenerystack/sun";
import { PlanetType } from "../../common/model/PlanetType.js";
import {
  FLAT_PANEL_PUSH_BUTTON_OPTIONS,
  LIGHT_SURFACE_TEXT_FILL,
} from "../../common/PlanetaryConfigurationsButtonOptions.js";
import { PlanetaryConfigurationsPanel } from "../../common/PlanetaryConfigurationsPanel.js";
import {
  BIG_READOUT_FONT,
  fixed,
  heading,
  label,
  READOUT_FONT,
  radioGroup,
  SMALL_FONT,
} from "../../common/view/viewUtils.js";
import { StringManager } from "../../i18n/StringManager.js";
import PlanetaryConfigurationsColors from "../../PlanetaryConfigurationsColors.js";
import { DAYS_PER_YEAR, PANEL_ROW_SPACING } from "../../PlanetaryConfigurationsConstants.js";
import { type PeriodsModel, SolveFor, TimeUnit } from "../model/PeriodsModel.js";
import { formatInput, formatInputYears } from "./periodFormats.js";

export class PeriodCalculatorPanel extends PlanetaryConfigurationsPanel {
  public readonly interactiveNodes: readonly Node[];

  public constructor(model: PeriodsModel, keypadDialog: KeypadDialog, width: number) {
    const strings = StringManager.getInstance();
    const p = strings.getPeriodsStrings();
    const common = strings.getCommonStrings();
    const periodsA11y = strings.getPeriodsA11yStrings();
    const a11y = periodsA11y.controls;
    const innerWidth = width - 24;
    const secondary = PlanetaryConfigurationsColors.secondaryTextColorProperty;

    const typeRadio = radioGroup(
      model.planetTypeProperty,
      [
        { value: PlanetType.INFERIOR, stringProperty: common.inferiorStringProperty },
        { value: PlanetType.SUPERIOR, stringProperty: common.superiorStringProperty },
      ],
      a11y.planetTypeStringProperty,
    );
    const solveRadio = radioGroup(
      model.solveForProperty,
      [
        { value: SolveFor.SIDEREAL, stringProperty: p.siderealFromSynodicStringProperty },
        { value: SolveFor.SYNODIC, stringProperty: p.synodicFromSiderealStringProperty },
      ],
      a11y.solveForStringProperty,
      "vertical",
      innerWidth - 30,
    );
    const unitRadio = radioGroup(
      model.unitProperty,
      [
        { value: TimeUnit.YEARS, stringProperty: common.yearsStringProperty },
        { value: TimeUnit.DAYS, stringProperty: common.daysStringProperty },
      ],
      a11y.unitsStringProperty,
    );

    // ── Input ────────────────────────────────────────────────────────────────
    const inputNameProperty = new DerivedProperty(
      [model.solveForProperty, p.synodicInputStringProperty, p.siderealInputStringProperty],
      (solveFor, synodic, sidereal) => (solveFor === SolveFor.SIDEREAL ? synodic : sidereal),
    );
    const inputStringProperty = new DerivedProperty(
      [model.inputProperty, model.unitProperty, common.yearsPatternStringProperty, common.daysPatternStringProperty],
      (value, unit, yearsPattern, daysPattern) =>
        StringUtils.fillIn(unit === TimeUnit.YEARS ? yearsPattern : daysPattern, { value: formatInput(value, unit) }),
    );
    const inputText = new Text(inputStringProperty, {
      font: READOUT_FONT,
      fill: LIGHT_SURFACE_TEXT_FILL,
      maxWidth: innerWidth - PERIOD_CALCULATOR_PANEL_SETTINGS.INPUT_TEXT_MAX_WIDTH_OFFSET,
    });
    let submitted = false;
    const inputButton = new RectangularPushButton({
      ...FLAT_PANEL_PUSH_BUTTON_OPTIONS,
      content: inputText,
      minWidth: PERIOD_CALCULATOR_PANEL_SETTINGS.INPUT_BUTTON_MIN_WIDTH,
      xMargin: PERIOD_CALCULATOR_PANEL_SETTINGS.INPUT_BUTTON_X_MARGIN,
      yMargin: PERIOD_CALCULATOR_PANEL_SETTINGS.INPUT_BUTTON_Y_MARGIN,
      accessibleName: new PatternStringProperty(a11y.inputPatternStringProperty, {
        quantity: inputNameProperty,
        value: inputStringProperty,
      }),
      listener: () => {
        submitted = false;
        keypadDialog.beginEdit(
          (value: number) => {
            model.inputProperty.value = value;
            submitted = true;
          },
          model.inputRange(),
          p.keypadRangePatternStringProperty,
          () => undefined,
        );
      },
    });

    // ── Formula ──────────────────────────────────────────────────────────────
    const formulaProperty = new DerivedProperty([model.planetTypeProperty], (type) =>
      type === PlanetType.INFERIOR ? "1/<i>S</i> = 1/<i>P</i> − 1/<i>E</i>" : "1/<i>S</i> = 1/<i>E</i> − 1/<i>P</i>",
    );
    const substitutedProperty = new DerivedProperty(
      [model.planetTypeProperty, model.solveForProperty, model.inputYearsProperty, model.resultYearsProperty],
      (type, solveFor, input, result) => {
        const entered = formatInputYears(input);
        const computed = result === null ? "?" : fixed(result, PERIOD_CALCULATOR_PANEL_SETTINGS.RESULT_DECIMALS);
        const s = solveFor === SolveFor.SIDEREAL ? entered : computed;
        const pValue = solveFor === SolveFor.SIDEREAL ? computed : entered;
        return type === PlanetType.INFERIOR ? `1/${s} = 1/${pValue} − 1/1` : `1/${s} = 1/1 − 1/${pValue}`;
      },
    );

    // ── Result ───────────────────────────────────────────────────────────────
    const resultNameProperty = new DerivedProperty(
      [model.solveForProperty, p.siderealResultStringProperty, p.synodicResultStringProperty],
      (solveFor, sidereal, synodic) => (solveFor === SolveFor.SIDEREAL ? sidereal : synodic),
    );
    const resultStringProperty = new DerivedProperty(
      [model.resultYearsProperty, common.yearsAndDaysPatternStringProperty],
      (result, pattern) =>
        result === null
          ? ""
          : StringUtils.fillIn(pattern, {
              years: fixed(result, PERIOD_CALCULATOR_PANEL_SETTINGS.RESULT_DECIMALS),
              days: fixed(result * DAYS_PER_YEAR, 1),
            }),
    );
    const resultText = new Text(resultStringProperty, {
      font: BIG_READOUT_FONT,
      fill: PlanetaryConfigurationsColors.textColorProperty,
      maxWidth: innerWidth,
    });
    const noSolutionStringProperty = new DerivedProperty(
      [
        model.noSolutionReasonProperty,
        p.noSolutionSuperiorSynodicStringProperty,
        p.noSolutionSuperiorSiderealStringProperty,
        p.noSolutionInferiorSiderealStringProperty,
      ],
      (reason, superiorSynodic, superiorSidereal, inferiorSidereal) =>
        reason === null ? "" : { superiorSynodic, superiorSidereal, inferiorSidereal }[reason],
    );
    const noSolution = new RichText(noSolutionStringProperty, {
      font: SMALL_FONT,
      fill: PlanetaryConfigurationsColors.retrogradeColorProperty,
      lineWrap: innerWidth,
    });
    model.resultYearsProperty.link((result) => {
      resultText.visible = result !== null;
      noSolution.visible = result === null;
    });

    // ── Announcements ────────────────────────────────────────────────────────
    const announcedResultProperty = new PatternStringProperty(periodsA11y.resultPatternStringProperty, {
      quantity: resultNameProperty,
      value: resultStringProperty,
    });
    const announceResult = (): void => {
      inputButton.addAccessibleResponse(
        model.resultYearsProperty.value === null ? noSolutionStringProperty.value : announcedResultProperty.value,
      );
    };
    model.planetTypeProperty.lazyLink(announceResult);
    model.solveForProperty.lazyLink(announceResult);
    // Wait for the dialog to close: responses from the screen behind an open dialog are dropped.
    keypadDialog.isShowingProperty.lazyLink((isShowing) => {
      if (!isShowing && submitted) {
        submitted = false;
        announceResult();
      }
    });

    const sectionLabel = (stringProperty: TReadOnlyProperty<string>): Text =>
      label(stringProperty, { maxWidth: innerWidth, fill: secondary });

    super(
      new VBox({
        align: "left",
        spacing: PANEL_ROW_SPACING + 2,
        children: [
          heading(p.calculatorStringProperty, innerWidth),
          sectionLabel(common.planetTypeStringProperty),
          typeRadio,
          sectionLabel(p.solveForStringProperty),
          solveRadio,
          sectionLabel(p.unitsStringProperty),
          unitRadio,
          sectionLabel(inputNameProperty),
          inputButton,
          new RichText(formulaProperty, { font: READOUT_FONT, fill: PlanetaryConfigurationsColors.textColorProperty }),
          new Text(substitutedProperty, { font: SMALL_FONT, fill: secondary, maxWidth: innerWidth }),
          label(p.earthPeriodNoteStringProperty, { font: SMALL_FONT, fill: secondary, maxWidth: innerWidth }),
          sectionLabel(resultNameProperty),
          resultText,
          noSolution,
        ],
      }),
      { minWidth: width, maxWidth: width, align: "left" },
    );
    this.interactiveNodes = [typeRadio, solveRadio, unitRadio, inputButton];
  }
}
