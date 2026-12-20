import { p, c, line, dots, ring, rect, rot, sparkle, white, ink } from './geometry.js';

const red = 'EA3658',
  orange = 'FF8437',
  gold = 'FFCE47',
  blue = '4175E3',
  aqua = '5BE4DB',
  pink = 'FF94C2',
  navy = '222140',
  lilac = 'BA9AFB',
  cream = 'FFF4D9';

// Accessories share the same model coordinates as the two Upstream paths.
// Hats stop above the brow. The ear cup is the exception and sits behind the eye.
const cap =
  p(blue, 'M30 16Q33-10 59-10Q81-9 85 12Z') +
  p(navy, 'M53-10Q73-8 74 12L85 12Q80-10 53-10Z') +
  c(gold, 56, -10, 3) +
  sparkle(cream, 54, 2, 7);
export const hats = {
  cap: cap + p(gold, 'M30 14L83 7Q104 5 110 11L31 19Z'),
  backward: cap + p(gold, 'M31 11L85 8L85 13L9 22Q12 14 31 11Z') + rect(navy, 65, 6, 14, 7, 3),
  cowboy:
    p('A65732', 'M34 14L37-10Q38-19 49-14Q58-10 67-16Q76-21 80-12L86 9Z') +
    p(navy, 'M35 4L83-1L85 8L34 13Z') +
    p('E38E46', 'M13 7Q19 14 37 9L85 4Q97 4 105-6Q107 13 81 14L34 20Q14 23 13 7Z') +
    sparkle(cream, 60, 8, 7),
  crown: rot(
    -9,
    60,
    10,
    p(gold, 'M34 16L29-10L48 0L59-19L72-1L89-12L85 16Z') +
      line(orange, 3, 'M36 11H83') +
      dots(red, [59, 1, 4], [38, 4, 2.4], [80, 4, 2.4]) +
      dots(cream, [29, -10, 3], [59, -19, 3], [89, -12, 3]),
  ),
  grad: rot(
    -8,
    61,
    9,
    rect(navy, 37, -4, 46, 20, 4) +
      p('494582', 'M10-5L58-20L106-5L58 7Z') +
      line(gold, 2.8, 'M59-6L22-1V18') +
      p(gold, 'M22 13L16 28H28Z') +
      c(orange, 59, -6, 3),
  ),
  beret: rot(
    -9,
    56,
    10,
    rect(navy, 33, 6, 49, 11, 4) +
      rect(red, 47, -13, 5, 10, 2) +
      p(red, 'M32 13C-6 7 38-11 60-8Q86-6 86 10Z') +
      line(cream, 2.5, 'M29 5Q32 1 43 0'),
  ),
  viking:
    p(cream, 'M44 10Q14 23 12-17Q21-2 43-5Z M73 5Q103 12 102-23Q93-7 70-9Z') +
    p('737DA7', 'M29 17C35-20 81-25 89 9Z') +
    p(gold, 'M27 13L90 5L91 12L27 21Z M54-11L63-12L66 12L57 13Z') +
    dots(navy, [35, 16, 1.8], [47, 14, 1.8], [76, 11, 1.8], [85, 10, 1.8]),
  flower:
    p('167957', 'M46 24Q44-1 19 4Q24 26 46 24M43 23Q45 2 69 4Q65 25 43 23') +
    dots(pink, [43, -1, 8], [33, 7, 8], [53, 7, 8], [37, 18, 8], [49, 18, 8]) +
    c(gold, 43, 9, 7),
  cat:
    p(navy, 'M29 31L25-8Q40-6 54 13L70 11Q78-6 93-9L88 15Q60 6 29 31') +
    p(pink, 'M33 19L31 0L45 13Z M77 11L87 0L85 12Z'),
  antenna:
    line('627DA0', 4, 'M59 13Q53 0 33-7M63 14Q66-2 85-13') +
    dots(red, [33, -7, 7], [85, -13, 7]) +
    dots(cream, [31, -9, 2.5], [83, -15, 2.5]) +
    rot(-9, 60, 12, rect(navy, 46, 7, 30, 10, 4) + rect(aqua, 52, 10, 18, 3, 1)),
};
export function expression(color) {
  return {
    original: c(color, 88, 27, 5.5),
    curious: c(color, 88, 28, 6) + c(white, 90, 26, 2) + line(color, 2.5, 'M81 20Q85 16 90 18'),
    surprise: ring(color, 3, 88, 27, 7) + c(color, 88, 27, 2.6),
    sly: p(color, 'M80 30L96 22Q96 38 80 30Z'),
    focus: p(color, 'M80 22L96 28Q83 39 80 22Z') + line(color, 2.5, 'M80 20L96 26'),
    pixel: rect(color, 82, 21, 12, 12) + rect(white, 84, 23, 4, 4),
    robot: c(navy, 88, 27, 8) + ring(aqua, 2.2, 88, 27, 5.5) + c(red, 88, 27, 3),
  };
}
// Frames are open at the eye. Dark lenses use the light version of each expression.
export const eyewear = {
  round: line(navy, 3, 'M55 22L77 26M99 26H109') + c(cream, 88, 27, 11) + ring(navy, 3.2, 88, 27, 11),
  square:
    line('14515E', 3.6, 'M50 22L85 26') +
    rect('14515E', 71, 15, 34, 24, 5) +
    rect('D6FFFA', 75, 19, 26, 16, 2),
  sun:
    line(navy, 4, 'M45 20L75 22') +
    p(navy, 'M68 16L109 18L105 31Q103 39 87 38Q71 38 68 16Z') +
    line('8795B5', 2, 'M101 22L98 28'),
  aviator:
    line('824C1D', 3, 'M56 21L84 24') +
    p(gold, 'M68 19Q87 10 108 18Q107 44 84 39Q70 36 68 19') +
    p(navy, 'M72 21Q86 14 104 20Q103 40 85 36Q76 35 72 21'),
  swim:
    line('205B86', 5, 'M42 22L86 26') +
    rect(blue, 66, 17, 43, 21, 9) +
    rect('B6FFF9', 71, 20, 33, 15, 7) +
    rect(orange, 62, 19, 6, 12, 2),
  pixel:
    p(ink, 'M52 17H110V26H105V34H99V38H79V34H74V28H69V23H52Z') +
    p(white, 'M74 21H78V25H74ZM78 25H82V29H78ZM99 21H103V25H99Z'),
};
export const faces = {
  small: p(navy, 'M104 37C97 32 94 42 89 42Q94 47 104 41Q115 45 119 37Q111 39 104 37Z'),
  bushy: p('68371F', 'M102 38Q88 31 78 49L87 47L84 52L101 45L104 49L110 44L126 46Q117 29 102 38'),
  beard:
    p('89402E', 'M76 39Q95 43 117 31L115 46L111 44L106 57L102 54L91 61L86 53L83 54Z') +
    p('C5683F', 'M82 42Q95 49 111 38L101 50L97 49L92 55Z'),
  goatee: p(navy, 'M92 39L111 33L106 47L98 54Z'),
  blush: dots(red, [70, 34, 4.3], [107, 30, 2.8]),
  teeth: p(white, 'M94 37L103 34L105 44L97 46Z M104 34L112 31L114 40L106 43Z'),
};
// Objects sit in the empty arc below the gill, above the returning tail.
export function objects(fg) {
  return {
    laptop:
      rect(navy, 54, 58, 29, 20, 3) +
      rect(aqua, 57, 61, 23, 14) +
      p(fg, 'M50 78H86L82 82H54Z') +
      line(navy, 2, 'M62 65L65 68L62 71M69 71H74'),
    keyboard: rot(
      -12,
      68,
      70,
      rect(navy, 49, 61, 38, 19, 3) +
        Array.from({ length: 14 }, (_, i) =>
          rect(i === 0 ? red : cream, 51.5 + 5 * (i % 7), 63 + 5 * Math.floor(i / 7), 3, 3, 0.6),
        ).join('') +
        rect(aqua, 59, 74, 17, 3, 1),
    ),
    bone: rot(
      -17,
      68,
      69,
      line(fg, 3, 'M51 69H74M50 63L56 69L50 75M61 64L65 69L61 74M67 64L71 69L67 74') +
        p(fg, 'M74 62Q84 62 88 69Q84 76 74 76Z'),
    ),
    rocket: rot(
      36,
      69,
      68,
      p(red, 'M62 68Q54 74 58 83L69 77L80 83Q85 74 75 68') +
        p(gold, 'M64 78Q65 85 69 88Q74 84 74 78') +
        p(cream, 'M62 77Q58 62 69 51Q80 62 76 77Z') +
        c(blue, 69, 66, 4),
    ),
    game:
      p(navy, 'M55 61Q60 58 67 62Q77 58 81 62Q91 84 80 80L73 74H63L54 81Q44 83 55 61') +
      line(white, 2.5, 'M57 68H64M60.5 65V71') +
      dots(red, [75, 69, 2], [79, 65, 2]),
    bug:
      line(fg, 2.8, 'M58 62L79 78M56 70H81M58 78L79 62M64 55L73 62M73 55L64 62') +
      c(navy, 68.5, 63, 6) +
      c(red, 68.5, 71, 9) +
      line(navy, 2, 'M68.5 63V79') +
      dots(navy, [65, 69, 1.6], [73, 73, 1.6]),
    cursor: rect(fg, 61, 58, 15, 22),
    braces: line(
      fg,
      3.6,
      'M64 58C55 58 63 69 54 69C63 69 55 80 64 80M73 58C82 58 74 69 83 69C74 69 82 80 73 80',
    ),
    terminal:
      rect(navy, 52, 57, 32, 24, 3) +
      rect(lilac, 52, 57, 32, 5, 1.5) +
      line(aqua, 2.4, 'M58 66L63 71L58 76M67 76H75'),
    boomerang:
      p(orange, 'M53 80Q52 72 62 58Q66 54 71 57L86 66Q90 71 83 71L67 66L58 81Q55 85 53 80') +
      line(cream, 3, 'M59 63L65 67M76 62L73 67'),
  };
}
export function patterns(accent) {
  let scales = '',
    pixels = '';
  for (let row = 0; row < 9; row++)
    for (let col = 0; col < 5; col++) {
      const x = col * 13 + (row % 2) * 6,
        y = 15 + row * 11;
      scales += 'M' + x + ' ' + y + 'q6 12 13 0';
      if ((row + col * 3) % 5 < 2) pixels += rect((row * col) % 3 ? accent : orange, x, y, 7, 7);
    }
  return {
    scales: line(accent, 2, scales),
    pixel: pixels,
    trout:
      line(red, 7, 'M60 16C9 29 5 97 61 109') +
      dots(accent, [36, 26, 2], [30, 33, 2.5], [28, 59, 1.8], [19, 69, 2], [24, 76, 1.9], [38, 87, 2]),
  };
}
function flag(colors) {
  return rot(
    6,
    99,
    86,
    colors
      .map((f, i) => rect(f, 64, 57 + (i * 54) / colors.length, 72, 54 / colors.length + 0.4))
      .join(''),
  );
}
export const tails = {
  metal: flag(['4F6477', '8FADBE', 'E4F5FF', '97BBCC', '536C85']),
  glass: flag(['27C2C9', '91EEE8', 'C7FAF6', '73E2EB']),
  flame: p(orange, 'M79 95L106 69L96 93L119 103L82 107Z') + p(gold, 'M81 101L98 85L93 98L106 102Z'),
  trans: flag(['5BCEFA', 'F5A9B8', white, 'F5A9B8', '5BCEFA']),
  bi: flag(['D60270', 'D60270', '9B4F96', '0038A8', '0038A8']),
  pan: flag(['FF218C', 'FFD800', '21B1FF']),
  nonbinary: flag(['FFF430', white, '9C59D1', '242424']),
};
export const skies = {
  geometry: ['CACDFF', p('A2A9EE', 'M-40-50L150-25L72 22L-40 119Z M50 180L170 20V180Z')],
  water: [
    '155D82',
    p('277F9F', 'M-50-50L90-40L-20 87Z M94-50H120L-24 130Z') +
      ring('66CDDA', 2, 114, 12, 4) +
      ring('66CDDA', 2, 10, 90, 5) +
      c('66CDDA', 104, 4, 2.5),
  ],
};
