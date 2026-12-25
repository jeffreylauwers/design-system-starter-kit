/**
 * A drawn landscape (4:3) as the sample picture of a matrix.
 *
 * As a data URI, because the walker can only read a picture into a canvas that
 * does not come from another origin. The colors belong to the picture and are
 * not tokens: a designer replaces it with their own.
 */
export function landscape({ sky, sun, far, near }) {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="${sky}"/>
    <circle cx="590" cy="205" r="52" fill="${sun}"/>
    <path d="M0 470 L230 240 L430 440 L560 330 L800 520 V600 H0 Z" fill="${far}"/>
    <path d="M0 540 L300 410 L520 520 L680 460 L800 505 V600 H0 Z" fill="${near}"/>
  </svg>`
  )}`;
}

/** A neutral landscape (4:3), so it is clear at a glance that a picture belongs here. */
export const SAMPLE_PICTURE = landscape({
  sky: '#dfe3e8',
  sun: '#f7f8fa',
  far: '#b4bcc6',
  near: '#929daa',
});
