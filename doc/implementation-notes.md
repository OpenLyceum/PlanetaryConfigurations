# Planetary Configurations — Implementation Notes

The [model](model.md) derives the event phases and gives numerical handout checks.

## Architecture

Five screens live under `src/orbits/`, `src/configurations/`, `src/synodic/` (`SynodicMotion*`
files), `src/periods/`, and `src/ptolemaic/`, sharing `src/common/` and `src/preferences/`.

Orbits and Synodic Motion keep separate clocks in years. Ptolemaic uses days.
Configurations stores the planet longitude directly. Periods has a calculator
and an independent chart marker. The `?showRealPeriods` flag seeds the preference
read by `OrbitalDataPanel` and affects only the Orbits comparison column.

## Key design decisions

- `orbitalMath.ts` defines east as positive. SolarSystemModels reverses the
  elongation sign. Preserve the convention when reusing zodiac or orbit code.
- `synodicEvents.ts` searches in increasing phase for both planet orders.
  Treat both sides of the phase seam as the same event. Otherwise a step
  from a pause can immediately stop at the same configuration.
- `SynodicMotionModel` derives positions and trail samples from the pair and time.
  Zero Counter changes the time origin for the readout. The trail covers
  1.25 synodic periods constrained to 0.4–2.5 years. Resampling keeps reverse
  steps and planet changes consistent. The next-event readout gives the name
  only so students measure the interval themselves.
- `orbitSeparation.ts` keeps the hypothetical radius out of a band around the
  other orbit. A step inward from a band edge crosses to the far edge, so
  arrow keys never stick.
- Changing the hypothetical radius also shifts that planet's epoch longitude.
  The longitude is computed from t = 0, so a new period alone would move the
  planet by all the elapsed time at once.
- Apply Ptolemaic presets directly. Geometry at an arbitrary day supplies
  both the path and the finite difference used for the motion sign.

## Zodiac data

The frozen `src/common/model/ZodiacConstellationsData.ts` comes from the
SolarSystemModels conversion of NAAP Flash star positions. When refreshing
from `SolarSystemModels/src/common/ZodiacConstellationsData.ts`, retain the local
namespace and constants imports and verify the direction of increasing longitude.

## Layout

`src/common/view/ScreenLayout.ts` splits each screen's `layoutBounds` into named, disjoint
rectangles.

- `viewAndPanelsLayout` is used by Orbits and Configurations.
- `skyLayout` is used by Synodic Motion and Ptolemaic, which share the same arrangement so the two
  explanations of retrograde motion can be compared screen to screen.
- `periodsLayout` is used by Periods.

Every screen view adds its content with `placeInRegion(node, region, align)`. This wraps the node in an
`AlignBox` over the region and caps the node's `maxWidth`/`maxHeight` to it, so longer French and
Spanish labels shrink instead of spilling into a neighbour. Graphic views clip to their own rounded
rectangle. Combo-box lists open in a top-level `listParent` node. That is the only place content may
overlap.

## Accessibility

`makeRotatable` in `src/common/view/BodyNode.ts` supports pointer angles and
arrow-key increments (5°, or 1° with Shift). A pointer drag keeps the angle at
which the planet was grabbed, because a few pixels are weeks for an outer planet. Keyboard rotation bypasses
snapping to allow small moves away from events. Configurations snaps within
4° of phase. Synodic Motion converts rotation to elapsed time and checks
adjacent events for a configuration less than six days away, excluding
stations. Event pauses, jumps between events, Zero Counter and new calculator
results trigger spoken feedback. The Orbits table has an equivalent list, and the
Synodic Motion summary gives the longitudes and tick offsets shown on the zodiac strip.

The Periods marker is an `AccessibleSlider` over log₁₀(a). Keep the drag
handler pointer-only so arrows, Home/End and Page keys have a single owner.

## Localized names

The `FollowingStringProperty` in `viewUtils.ts` disposes its derived source
as well as the dynamic binding. Otherwise changing planets or events leaves
the source attached to a model that outlives the label.

## Testing

- `tests/common/orbitalMath.test.ts` and `tests/common/synodicEvents.test.ts`
  check the period table, elongation signs and station times.
  `tests/synodic/SynodicMotionModel.test.ts` checks the counter and returns
  against the zodiac. Q13 belongs to the orbital math and Periods tests.
- `tests/memory-leak.test.ts` keeps the model choice alive when dropping
  the planet and event name bindings.
- `tests/common/ScreenLayout.test.ts` checks disjoint regions.
  `tests/browser/layout.spec.ts` checks rendered layouts across locales.
  Set `SCREENSHOT_DIR` to retain images including projector mode.
- `tests/browser/interaction.spec.ts` drags a planet with the mouse and checks
  button names and announcements.
