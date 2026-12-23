/**
 * skyPositionStrings.ts
 *
 * Text equivalents of the zodiac strip for screen readers: where the Sun and the target appear
 * along the ecliptic, and how far each has moved from its reference tick (handout Q14, Q15).
 */

import { DerivedProperty, PatternStringProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { mod2pi, toDegrees, wrapPi } from "../../common/model/orbitalMath.js";
import { elongationStringProperty } from "../../common/view/elongationStrings.js";
import { fixed, planetNameProperty } from "../../common/view/viewUtils.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { SynodicMotionModel } from "../model/SynodicMotionModel.js";

/** The apparent ecliptic longitudes of the Sun and the target. */
export function skyPositionsStringProperty(model: SynodicMotionModel): TReadOnlyProperty<string> {
  const a11y = StringManager.getInstance().getSynodicMotionA11yStrings();
  const degrees = (longitudeProperty: TReadOnlyProperty<number>): TReadOnlyProperty<string> =>
    new DerivedProperty([longitudeProperty], (longitude) => fixed(toDegrees(mod2pi(longitude)), 1));
  return new PatternStringProperty(a11y.skyPositionsPatternStringProperty, {
    sunLongitude: degrees(model.sunApparentLongitudeProperty),
    target: planetNameProperty(model.targetChoiceProperty),
    targetLongitude: degrees(model.targetApparentLongitudeProperty),
  });
}

/** How far the Sun and the target are from their reference ticks, or that there are no ticks. */
export function referenceOffsetsStringProperty(model: SynodicMotionModel): TReadOnlyProperty<string> {
  const a11y = StringManager.getInstance().getSynodicMotionA11yStrings();
  const offset = (
    longitudeProperty: TReadOnlyProperty<number>,
    referenceProperty: TReadOnlyProperty<number | null>,
  ): TReadOnlyProperty<string> =>
    // Like an elongation, an offset is positive toward the east.
    elongationStringProperty(
      new DerivedProperty([longitudeProperty, referenceProperty], (longitude, reference) =>
        reference === null ? 0 : wrapPi(longitude - reference),
      ),
    );
  const offsetsProperty = new PatternStringProperty(a11y.referenceOffsetsPatternStringProperty, {
    sunOffset: offset(model.sunApparentLongitudeProperty, model.referenceSunLongitudeProperty),
    target: planetNameProperty(model.targetChoiceProperty),
    targetOffset: offset(model.targetApparentLongitudeProperty, model.referenceTargetLongitudeProperty),
  });
  return new DerivedProperty(
    [model.referenceSunLongitudeProperty, offsetsProperty, a11y.noReferencesStringProperty],
    (reference, offsets, noReferences) => (reference === null ? noReferences : offsets),
  );
}
