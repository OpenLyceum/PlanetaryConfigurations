import { BODY_NODE_SETTINGS } from "../../PlanetaryConfigurationsConstants.js";
/**
 * BodyNode.ts
 *
 * A planet or the Sun drawn in an orbit view: a filled disc, an optional ring for the
 * observer's planet, and an optional name label placed radially outward from the Sun
 * so it never sits on top of an orbit line.
 *
 * Planets that the student can move get {@link makeRotatable}: a pointer drag that
 * reports the angle around the Sun, plus arrow-key rotation for keyboard users.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { Vector2 } from "scenerystack/dot";
import { Circle, DragListener, KeyboardListener, Node, Text, type TPaint } from "scenerystack/scenery";
import PlanetaryConfigurationsColors from "../../PlanetaryConfigurationsColors.js";
import {
  KEYBOARD_FINE_ROTATION_DEGREES,
  KEYBOARD_ROTATION_DEGREES,
  PLANET_TOUCH_DILATION,
} from "../../PlanetaryConfigurationsConstants.js";
import { toRadians } from "../model/orbitalMath.js";
import PlanetaryConfigurationsHotkeyData from "../PlanetaryConfigurationsHotkeyData.js";
import { SMALL_FONT } from "./viewUtils.js";

export type BodyNodeOptions = {
  readonly labelStringProperty?: TReadOnlyProperty<string> | null;
  readonly ring?: boolean;
  readonly glow?: boolean;
};

const LABEL_GAP: number = BODY_NODE_SETTINGS.LABEL_GAP;

export class BodyNode extends Node {
  private readonly disc: Circle;
  private readonly glow: Circle | null;
  private radius: number;
  private readonly labelText: Text | null;

  public constructor(radius: number, fill: TPaint, options: BodyNodeOptions = {}) {
    super();
    this.radius = radius;
    this.glow =
      options.glow === true
        ? new Circle(radius * BODY_NODE_SETTINGS.GLOW_FACTOR, {
            fill: PlanetaryConfigurationsColors.sunGlowColorProperty,
          })
        : null;
    if (this.glow !== null) {
      this.addChild(this.glow);
    }
    this.disc = new Circle(radius, {
      fill,
      stroke: options.ring === true ? PlanetaryConfigurationsColors.observerRingColorProperty : null,
      lineWidth: BODY_NODE_SETTINGS.DISC_LINE_WIDTH,
    });
    this.addChild(this.disc);
    this.labelText =
      options.labelStringProperty === undefined || options.labelStringProperty === null
        ? null
        : new Text(options.labelStringProperty, {
            font: SMALL_FONT,
            fill: PlanetaryConfigurationsColors.textColorProperty,
            maxWidth: BODY_NODE_SETTINGS.LABEL_TEXT_MAX_WIDTH,
            pickable: false,
          });
    if (this.labelText !== null) {
      this.addChild(this.labelText);
    }
    this.mouseArea = this.disc.bounds.dilated(PLANET_TOUCH_DILATION / 2);
    this.touchArea = this.disc.bounds.dilated(PLANET_TOUCH_DILATION);
  }

  public setFill(fill: TPaint): void {
    this.disc.fill = fill;
  }

  /**
   * Resizes the disc. The pointer areas keep their original size, so a small planet stays easy
   * to grab. Call {@link setViewPosition} afterwards to place the label.
   */
  public setRadius(radius: number): void {
    this.radius = radius;
    this.disc.radius = radius;
    this.disc.lineWidth = Math.min(BODY_NODE_SETTINGS.DISC_LINE_WIDTH, radius / 2);
    if (this.glow !== null) {
      this.glow.radius = radius * BODY_NODE_SETTINGS.GLOW_FACTOR;
    }
  }

  public setLabelVisible(visible: boolean): void {
    if (this.labelText !== null) {
      this.labelText.visible = visible;
    }
  }

  /**
   * Moves the body to `viewPosition` and places the label outward from `sunViewPosition`.
   */
  public setViewPosition(viewPosition: Vector2, sunViewPosition: Vector2): void {
    this.translation = viewPosition;
    if (this.labelText !== null) {
      const outward = viewPosition.minus(sunViewPosition);
      const direction = outward.magnitude > 1e-6 ? outward.normalized() : new Vector2(0, -1);
      // Push the label's box just clear of the disc along the outward direction.
      const offset =
        this.radius +
        LABEL_GAP / 2 +
        (Math.abs(direction.x) * this.labelText.width) / 2 +
        (Math.abs(direction.y) * this.labelText.height) / 2;
      this.labelText.center = direction.timesScalar(offset);
    }
  }
}

/**
 * How much to shrink the Sun and a planet whose orbit is drawn with radius `orbitRadius` (px), so
 * their discs leave part of the Sun–planet line visible. 1 when the orbit is large enough.
 */
export function bodyScaleForOrbit(orbitRadius: number, sunRadius: number, planetRadius: number): number {
  const scale = (BODY_NODE_SETTINGS.MAX_ORBIT_COVERAGE * orbitRadius) / (sunRadius + planetRadius);
  return Math.min(1, Math.max(BODY_NODE_SETTINGS.MIN_BODY_SCALE, scale));
}

/** Angle (rad) of a view point around `center`, counter-clockwise as seen on screen (screen y points down). */
function viewAngle(point: Vector2, center: Vector2): number {
  return Math.atan2(-(point.y - center.y), point.x - center.x);
}

/**
 * Starts a rotation drag of a body grabbed at `pointer`. The returned function maps later pointer
 * positions to the angle the body should have, keeping the angle between pointer and body fixed,
 * so grabbing a planet off-centre does not move it.
 * @internal Exported for unit tests; not part of the application API.
 */
export function startRotation(pointer: Vector2, body: Vector2, center: Vector2): (pointer: Vector2) => number {
  const grabOffset = viewAngle(pointer, center) - viewAngle(body, center);
  return (current) => viewAngle(current, center) - grabOffset;
}

/**
 * Makes `node` draggable around `centerViewPosition()` and rotatable with the arrow keys.
 *
 * @param dragToAngle - called with the view-space angle (rad, measured counter-clockwise on
 *   screen from +x) around the centre to which the pointer has dragged the node
 * @param rotateBy - called with an increment (rad, counter-clockwise positive) for key presses
 */
export function makeRotatable(
  node: Node,
  centerViewPosition: () => Vector2,
  dragToAngle: (angle: number) => void,
  rotateBy: (delta: number) => void,
  callbacks: { start?: () => void; end?: () => void; afterKey?: () => void } = {},
): void {
  node.cursor = "pointer";
  // Pointer-only: PlanetaryConfigurationsHotkeyData.ROTATE_* below owns the keyboard path and is
  // what the keyboard help renders. A RichDragListener would bind the same keys twice.
  let angleForPointer: ((pointer: Vector2) => number) | null = null;
  node.addInputListener(
    new DragListener({
      start: (event) => {
        callbacks.start?.();
        angleForPointer = startRotation(
          node.globalToParentPoint(event.pointer.point),
          node.translation,
          centerViewPosition(),
        );
      },
      end: () => {
        angleForPointer = null;
        callbacks.end?.();
      },
      drag: (event) => {
        if (angleForPointer !== null) {
          dragToAngle(angleForPointer(node.globalToParentPoint(event.pointer.point)));
        }
      },
    }),
  );
  node.addInputListener(
    new KeyboardListener({
      keyStringProperties: [
        ...PlanetaryConfigurationsHotkeyData.ROTATE_FORWARD.keyStringProperties,
        ...PlanetaryConfigurationsHotkeyData.ROTATE_BACKWARD.keyStringProperties,
        ...PlanetaryConfigurationsHotkeyData.ROTATE_FINE.keyStringProperties,
      ],
      fireOnHold: true,
      fire: (_event, keysPressed) => {
        const fine = PlanetaryConfigurationsHotkeyData.ROTATE_FINE.hasKeyStroke(keysPressed);
        const step = toRadians(fine ? KEYBOARD_FINE_ROTATION_DEGREES : KEYBOARD_ROTATION_DEGREES);
        const backward = keysPressed.endsWith("arrowLeft") || keysPressed.endsWith("arrowDown");
        rotateBy(backward ? -step : step);
        callbacks.afterKey?.();
      },
    }),
  );
}
