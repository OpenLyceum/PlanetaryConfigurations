# Planetary Configurations — Model

Students compare orbital motion with the apparent motion seen from another
planet. See [implementation notes](implementation-notes.md) for event selection and rendering.

## Overview

- **Orbits** starts playing at 60 simulated days per second on the inner scale.
  Switch to all six planets to compare speed, v = 29.78/√a km/s, with orbital radius a in AU.
- **Configurations** holds Earth below the Sun. Drag a planet initially at 20°
  heliocentric longitude. The superior orbit starts at 2 AU (range 1.2–4),
  the inferior option at 0.6 AU (0.2–0.9).
- **Synodic Motion** starts paused with Earth observing Mars. Zero the counter
  and pause at successive configurations or stationary points. Either body
  can be hypothetical (0.2–12 AU, initially 2.5). Its radius stays
  at least 0.02 AU from the other orbit, on the control's 0.01 AU grid, and the
  control shows the radius in use. Changing it keeps the planet's current longitude.
  Any change of the pair restarts the counter.
- **Periods** solves for a period and plots the result alongside an independent
  marker on a logarithmic distance axis (0.2–30 AU, initially 2.5).
- **Ptolemaic** starts paused on Mars. Students vary the epicycle and compare
  the resulting geocentric track with the heliocentric explanation.

The first four screens use circular orbits with P = a^(3/2) years and 365.25 days per year.

## Positions and elongation

- Heliocentric longitude: θ(t) = θ₀ + 2πt/P. θ₀ is the planet's J2000 mean longitude, so t = 0 is
  about 1 January 2000.
- Apparent longitude of a target seen from an observer: λ = atan2(y_t − y_o, x_t − x_o). The Sun's
  apparent longitude is atan2(−y_o, −x_o).
- **Signed elongation** e = wrap(λ_target − λ_sun) ∈ (−π, π]. **Positive is east** of the Sun (evening
  sky), negative is west (morning sky).
  - Earth is fixed below the Sun on the Configurations screen, so east is the left half of the view.
- Sky visibility (`skyVisibility`):
  - |e| < 15°: lost in the glare
  - |e| > 150°: up all night
  - otherwise: evening sky if east, morning sky if west.

## Configurations as phases

Let φ = θ_target − θ_observer, and define a phase that always increases: **u = φ** for an inferior
target (it moves faster) and **u = −φ** for a superior one. u advances at 2π/S, where the synodic
period is S = 1 / |1/P_t − 1/P_o|.

| u | inferior target | superior target |
|---|---|---|
| 0 | inferior conjunction | opposition |
| α | greatest elongation, west | quadrature, east |
| π | superior conjunction | conjunction |
| 2π − α | greatest elongation, east | quadrature, west |

α = acos(a_t/a_o) for an inferior target and acos(a_o/a_t) for a superior one. Greatest elongation is
asin(a_inner/a_outer).

**Event timing.** The next event after t is at t + mod2π(u_event − u(t)) · S/2π. A phase difference
within 10⁻⁹ radians of zero or one turn counts as a full cycle, so "next" is strictly later. "Previous" works the same way in
reverse.

## Retrograde motion

The rate of change of the target's apparent longitude is proportional to

    r_o²ω_o + r_t²ω_t − r_o r_t (ω_o + ω_t) cos φ      (ω = 2π/P)

- **Retrograde:** the expression is negative.
- **Stationary:** this happens at |φ| = φ_s, where cos φ_s = (r_o²ω_o + r_t²ω_t) / (r_o r_t (ω_o + ω_t)).
- **Timing:** retrograde motion runs from u = 2π − φ_s to u = φ_s and lasts S·φ_s/π.
- **Symmetry:** the formula is unchanged when observer and target are swapped.

## Values students should measure (circular orbits)

| Planet | P (yr) | S from Earth (d) | Greatest elongation | Retrograde (d) |
|---|---|---|---|---|
| Mercury | 0.2408 | 115.8 | 22.8° | 22.9 |
| Venus | 0.6148 | 582.9 | 46.3° | 42.1 |
| Mars | 1.8814 | 779.7 | — | 72.7 |
| Jupiter | 11.868 | 398.9 | — | 120.6 |
| Saturn | 29.452 | 378.1 | — | 137.6 |

These are rounded calculations from the radii in `PlanetChoice.ts` (0.387,
0.723, 1.524, 5.203 and 9.537 AU respectively, with Earth at 1 AU).
The optional comparison column in Orbits uses the separate measured means
in `OrbitalDataPanel.ts` (115.88, 583.92, 779.94, 398.88 and 378.09 days,
displayed to tenths). They do not drive the animation.

### Handout checks

| Question | Result |
|---|---|
| Q12 | Earth seen from Mars: S = 779.7 d, greatest elongation 41.0° |
| Q13 | S = 1.09 yr → P = 12.11 yr |
| Q14 | The Sun returns to the same place in Mars's sky after 687 d |
| Q15 | Starting at conjunction, Mars returns to the same zodiac place after about 711 d. This is neither period: it depends on where in the synodic cycle you start. |
| Q16 | Mars retrograde begins 353.5 d after conjunction and lasts 72.7 d |

## Periods calculator

| | Formula | Solving for P | Valid when |
|---|---|---|---|
| Inferior planet | 1/S = 1/P − 1/E | P = S/(1 + S) | P < E (when computing S) |
| Superior planet | 1/S = 1/E − 1/P | P = S/(S − 1) | S > 1 yr |

E = 1 yr. The superior branch also requires P > E when solving for S.
The initial input is S = 1.09 yr on that branch. Inputs span 0.01–200 years or the equivalent in days. When the condition fails, the calculator shows "no solution". The calculator's planet is
plotted on the chart at a = P^(2/3).

## Ptolemaic model

Coordinates are in deferent radii, with Earth at the origin.

- **Deferent.** Its centre is offset from Earth by the eccentricity e, toward the apogee angle.
- **Equant.** It sits at twice that offset.
- **Epicycle centre.** It moves on the deferent so that its angle is uniform as seen from the equant
  (`computeEpicycleCenter`, the NAAP Flash construction).
- **Superior planet.** The deferent is driven by the planet's mean motion, and the epicycle radius
  stays parallel to the Earth–Sun line.
- **Inferior planet.** The roles are swapped.
- **Sun.** It moves at 360°/365.25 d on a circle of radius 2.25, used only for direction.
- **Retrograde test.** Retrograde is decided numerically from the apparent longitude 0.25 day
  either side.

Epicycle radius ranges from 0 to 0.75 deferent radii, eccentricity from 0 to 0.2,
apogee from 0° to 360° and planetary mean motion from 0.01° to 4.5° per day.
The path spans 900 days.

## Simplifications and assumptions

Orbits are coplanar and prograde. Rounded J2000 starting angles set the scene
for the time-dependent circular model. The fixed geometry, rounded radii and
glare thresholds cannot predict actual observing dates or visibility. The
Ptolemaic construction is a geometric alternative with its own units.

## References

- [NAAP Solar System Models student guide](https://astro.unl.edu/naap/ssm/naap_ssm_sg.pdf)
  for the exercises and orbital radii. The shipped measured means have no
  observation dates or uncertainties recorded in the table.
- [Solar System Models](https://github.com/OpenLyceum/SolarSystemModels)
  supplies the equant construction and the zodiac background derived from
  NAAP Flash constellation data. See [implementation notes](implementation-notes.md#zodiac-data).
