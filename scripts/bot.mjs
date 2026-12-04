// Original Grok Bot eyes: a white circular face with two tilted black oval eyes on a dark rounded tile.
// Drawn from scratch in SVG. Shared by the page, the favicon and the OG image so they always match.
export const TILE = "#181010";
export const EYE_REST = { cx: 32, cy: 31 }; // midpoint of the two eyes in the 64x64 viewBox

// Two eyes lean "\" and sit on a gentle slope, like the mascot.
const eye = (x, y) =>
  `<ellipse cx="${x}" cy="${y}" rx="2.8" ry="6.5" transform="rotate(-36 ${x} ${y})" fill="${TILE}"/>`;

export const eyesMarkup = () => `${eye(26.5, 33.7)}${eye(37.5, 28.3)}`;

// Standalone SVG (favicon, OG image). `tile` false draws only the face.
export const botSvg = ({ tile = true, size = 64, rx = 18, eyesAttr = "" } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">` +
  (tile ? `<rect width="64" height="64" rx="${rx}" fill="${TILE}"/>` : "") +
  `<circle cx="32" cy="32" r="24" fill="#fff"/><g${eyesAttr}>${eyesMarkup()}</g></svg>`;

// Inline markup for the floating bot on the page (no xmlns needed).
export const botInline = () =>
  `<div class="bot" id="bot" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false">` +
  `<rect width="64" height="64" rx="18" fill="${TILE}"/><circle cx="32" cy="32" r="24" fill="#fff"/>` +
  `<g id="bot-eyes" transform="translate(0 0)">${eyesMarkup()}</g></svg></div>`;
