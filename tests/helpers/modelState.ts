/** Helpers for checking that reset() restores every Property of a model. */

import { BooleanProperty, ReadOnlyProperty } from "scenerystack/axon";

/** The current value of every Property that is a field of `model`, by field name. */
export function propertyValues(model: object): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const [name, field] of Object.entries(model)) {
    if (field instanceof ReadOnlyProperty) {
      values[name] = field.value;
    }
  }
  return values;
}

/** Flips every BooleanProperty of `model` other than the play state. */
export function toggleAll(model: object): void {
  for (const [name, field] of Object.entries(model)) {
    if (field instanceof BooleanProperty && name !== "isPlayingProperty") {
      field.value = !field.value;
    }
  }
}
