/**
 * Gives the sandbox a moment of air so a progress message can reach the UI.
 *
 * A fresh import has no await point at all in its loop: everything is then
 * only delivered when the whole set is done, and the indicator stands still on the
 * first item the whole time. A second import does have an await,
 * but relying on that would mean progress only works in the case
 * where you need it least.
 *
 * Shared by the variant loop of a component set and the loop of the icon set.
 */

/** Every how many items the loop gives the UI a turn. */
export const YIELD_EVERY = 8;

/** Waits one tick, so pending messages reach the UI. */
export const yieldToUi = () => new Promise((resolve) => setTimeout(resolve, 0));
