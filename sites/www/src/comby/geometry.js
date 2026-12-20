// The two approved Upstream outlines in the original drawing coordinates.
export const body =
  'M118 29 C93 5 52 4 27 31 Q6 37 4 64 L14 59 C11 98 49 121 78 108 L73 98 C36 100 32 65 52 51 L47 66 Q63 59 67 46 Q57 39 57 26 Q72 56 118 29Z';
export const tail = 'M77 96 C88 87 88 70 109 62 Q107 76 100 87 Q114 89 124 102 C107 113 95 104 82 106Z';
export const paper = 'F4F4F0',
  ink = '111318',
  white = 'FFFFFF';
export const p = (f, d) => '<path fill="#' + f + '" d="' + d + '"/>';
export const line = (f, w, d) =>
  '<path fill="none" stroke="#' +
  f +
  '" stroke-linecap="round" stroke-linejoin="round" stroke-width="' +
  w +
  '" d="' +
  d +
  '"/>';
export const c = (f, x, y, r) =>
  '<circle fill="#' + f + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
export const dots = (f, ...arr) => arr.map((t) => c(f, ...t)).join('');
export const ring = (f, w, x, y, r) =>
  '<circle fill="none" stroke="#' +
  f +
  '" stroke-width="' +
  w +
  '" cx="' +
  x +
  '" cy="' +
  y +
  '" r="' +
  r +
  '"/>';
export const rect = (f, x, y, w, h, r = 0) =>
  '<rect fill="#' +
  f +
  '" x="' +
  x +
  '" y="' +
  y +
  '" width="' +
  w +
  '" height="' +
  h +
  '" rx="' +
  r +
  '"/>';
export const g = (tr, el) => '<g transform="' + tr + '">' + el + '</g>';
export const move = (x, y, s, el) => g('translate(' + x + ' ' + y + ') scale(' + s + ')', el);
export const rot = (a, x, y, el) => g('rotate(' + a + ' ' + x + ' ' + y + ')', el);
export const sparkle = (f, x, y, r) =>
  move(x, y, r / 10, p(f, 'M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10Z'));
export const glints = (f, ...arr) => arr.map((t) => sparkle(f, ...t)).join('');
export const heart = (f, x, y, s) => move(x, y, s / 10, p(f, 'M0-4C-6-13-16-3 0 8C16-3 6-13 0-4Z'));
export const clip = (id, path, el) =>
  el
    ? '<clipPath id="' +
      id +
      '"><path d="' +
      path +
      '"/></clipPath><g clip-path="url(#' +
      id +
      ')">' +
      el +
      '</g>'
    : '';
