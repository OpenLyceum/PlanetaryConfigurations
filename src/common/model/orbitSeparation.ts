/**
 * orbitSeparation.ts
 *
 * Keeps an adjustable orbit away from another planet's orbit. Equal orbits have an infinite
 * synodic period, so radii too close to the other orbit form a forbidden band. The band's
 * edges lie on the radius control's step grid, so the readout shows exactly the radius used.
 */

import { HYPOTHETICAL_A_STEP, MIN_ORBIT_SEPARATION } from "../../PlanetaryConfigurationsConstants.js";
import PlanetaryConfigurationsNamespace from "../../PlanetaryConfigurationsNamespace.js";

/** Slack (AU) for floating-point comparisons of radii. */
const EPSILON = 1e-9;

/** Steps per AU, an integer, so that dividing by it gives the cleanest decimal. */
const STEPS_PER_AU = 1 / HYPOTHETICAL_A_STEP;

/**
 * The allowed radius (AU) for a request to move an orbit from `current` to `requested` while
 * another planet orbits at `other`. A request inside the forbidden band stops at its near edge,
 * and a further step inward from that edge crosses to the far one, so single steps never stick.
 */
export function separateOrbit(requested: number, current: number, other: number): number {
  const lower = Math.floor((other - MIN_ORBIT_SEPARATION) * STEPS_PER_AU + EPSILON) / STEPS_PER_AU;
  const upper = Math.ceil((other + MIN_ORBIT_SEPARATION) * STEPS_PER_AU - EPSILON) / STEPS_PER_AU;
  if (requested <= lower + EPSILON || requested >= upper - EPSILON) {
    return requested;
  }
  if (Math.abs(current - lower) <= EPSILON) {
    return upper;
  }
  if (Math.abs(current - upper) <= EPSILON) {
    return lower;
  }
  if (current < lower) {
    return lower;
  }
  if (current > upper) {
    return upper;
  }
  // The other planet has just changed and its band now covers the current radius.
  return requested >= other ? upper : lower;
}

PlanetaryConfigurationsNamespace.register("separateOrbit", separateOrbit);
