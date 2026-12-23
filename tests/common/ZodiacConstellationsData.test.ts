import { describe, expect, it } from "vitest";
import { toDegrees } from "../../src/common/model/orbitalMath.js";
import { ECLIPTIC_CONSTELLATIONS } from "../../src/common/model/ZodiacConstellationsData.js";

/** Rough ecliptic longitude (degrees, J2000) of the middle of each constellation. */
const EXPECTED_LONGITUDES: Record<string, number> = {
  aries: 40,
  taurus: 70,
  gemini: 104,
  cancer: 127,
  leo: 155,
  virgo: 194,
  libra: 230,
  scorpius: 255,
  sagittarius: 283,
  capricornus: 313,
  aquarius: 337,
  pisces: 12,
};

describe("zodiac data", () => {
  it("puts every constellation at its longitude, increasing eastward", () => {
    expect(new Set(ECLIPTIC_CONSTELLATIONS.map((c) => c.name))).toEqual(new Set(Object.keys(EXPECTED_LONGITUDES)));
    for (const { name, eclipticStars } of ECLIPTIC_CONSTELLATIONS) {
      const x = eclipticStars.reduce((sum, star) => sum + Math.cos(star.lon), 0);
      const y = eclipticStars.reduce((sum, star) => sum + Math.sin(star.lon), 0);
      const difference = toDegrees(Math.atan2(y, x)) - (EXPECTED_LONGITUDES[name] ?? Number.NaN);
      const distance = Math.abs(((difference + 540) % 360) - 180);
      expect(distance, `${name} is ${distance} degrees off`).toBeLessThan(12);
    }
  });
});
