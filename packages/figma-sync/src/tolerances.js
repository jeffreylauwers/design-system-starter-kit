/**
 * How much the value of a token may deviate from the measured value and still
 * count as the same value.
 *
 * Shared by the bindings on layers (`bindings.js`) and on shadows
 * (`effects.js`). Two separate copies can drift apart, and then
 * the same token binds on a border and not in a shadow.
 */

/** For sizes and other numbers, in px. */
export const NUMBER_TOLERANCE = 0.05;

/** For a color channel, on the 0..1 scale. */
export const CHANNEL_TOLERANCE = 0.005;
