/** Little faces, drawn in code. The same colour and shape always give the same face. */
export const COLORS = ['#ffd23f', '#4cc9f0', '#7ae582', '#ff8c42', '#b8a1ff', '#ff5d73', '#f7f0ff', '#2ec4b6'];
const SHAPES = [
  'M50 4a46 46 0 110 92 46 46 0 010-92z',
  'M26 6h48a20 20 0 0120 20v48a20 20 0 01-20 20H26A20 20 0 016 74V26A20 20 0 0126 6z',
  'M50 14a20 20 0 0136 14 22 22 0 010 44 20 20 0 01-36 14 20 20 0 01-36-14 22 22 0 010-44 20 20 0 0136-14z',
  'M43 8a14 14 0 0114 0l27 16a14 14 0 017 12v28a14 14 0 01-7 12L57 92a14 14 0 01-14 0L16 76a14 14 0 01-7-12V36a14 14 0 017-12z',
  'M50 4c10 14 40 26 40 54a40 38 0 01-80 0C10 30 40 18 50 4z',
  'M10 58C10 24 28 8 50 8s40 16 40 50v28c0 10-10 10-14 2-4-8-10-8-13 0s-9 8-13 0-9-8-13 0-9 8-13 0-10-8-13 0-11 8-11-2z'
];
const MOUTHS = ['M38 60q12 14 24 0', 'M40 61h20', 'M38 58q12 22 24 0z', 'M44 62a6 6 0 1012 0 6 6 0 10-12 0'];

export function face({ color = 0, shape = 0 }) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('face');
  const mouth = MOUTHS[(color + shape) % MOUTHS.length];
  // Only numbers and fixed text from this file go in here, never anything a person typed.
  svg.innerHTML = `<path d="${SHAPES[shape % SHAPES.length]}" fill="${COLORS[color % COLORS.length]}"/><g class="eyes"><circle cx="38" cy="44" r="5.5"/><circle cx="62" cy="44" r="5.5"/></g><path class="mouth" d="${mouth}"/>`;
  return svg;
}
export const FACES = { colors: COLORS.length, shapes: SHAPES.length };
