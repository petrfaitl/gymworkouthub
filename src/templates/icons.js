// Small inline SVG snippets copied from trackworkouthub (src/templates/icons.js).
// They are code, not asset files. Everything else uses plain text and emojis.
const svg = (inner, { fill = 'none', label = '' } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-full"${label ? ` role="img" aria-label="${label}"` : ' aria-hidden="true" focusable="false"'}>${inner}</svg>`;

export const icons = {
  timer: () => svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>'),
  reset: () => svg('<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>'),
  back: () => svg('<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>'),
  bolt: () => svg('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'),
};
