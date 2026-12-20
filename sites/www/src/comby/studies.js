// Approved character studies, separated at the drawing boundaries. Each part is
// reused by the editor. The original framing belongs to the hat, not the palette.
import {
  body,
  ink,
  white,
  p,
  line,
  c,
  ring,
  dots,
  rect,
  clip,
  move,
  rot,
  glints,
  sparkle,
  heart,
} from './geometry.js';
export const studies = {};
function add(id, name, bg, layers) {
  studies[id] = { name, bg, ...layers };
}

{
  const dark = '133F45',
    teal = '207568',
    coral = 'FC795D',
    cream = 'FFF4D3';
  add('wild-type', 'Wild Type', 'CDF1E4', {
    base: coral,
    fin: teal,
    mark:
      p(
        cream,
        'M30 88C22 69 36 43 62 43L71 43L67 71L46 74Q45 97 85 99L82 104Q39 110 30 88Z M56 23C64 37 86 36 120 28L114 45L65 49Z',
      ) +
      p(teal, 'M-2 85L12 58L18 54C19 26 57 8 110 23L119 27V1H0Z') +
      dots(
        dark,
        [15, 46, 2.7],
        [24, 36, 2.1],
        [36, 35, 3],
        [29, 48, 2],
        [44, 26, 2],
        [49, 34, 1.65],
        [57, 21, 2.3],
        [22, 60, 2.9],
        [30, 68, 1.65],
        [26, 80, 2.5],
        [35, 87, 1.6],
        [42, 94, 2],
      ),
    tip: dots(
      dark,
      [102, 73, 2.2],
      [96, 79, 1.7],
      [93, 89, 2.5],
      [101, 100, 2.3],
      [111, 100, 1.6],
      [87, 98, 1.4],
    ),
    eye: c(dark, 88, 27, 5.5),
    sky: ring('83CAB9', 2.4, 111, 11, 4.5) + c('83CAB9', 103, 1, 2.3) + ring('83CAB9', 2, 1, 90, 3.5),
  });
}
{
  const night = '191D44',
    blue = '878EFE',
    light = 'D5E1FF',
    sun = 'FFB73F',
    orange = 'FC7140';
  add('night-owl', 'Night Owl', night, {
    base: blue,
    fin: sun,
    center: 51,
    size: 168,
    sky:
      glints(light, [10, 8, 6], [116, 1, 4], [122, 59, 5], [11, 101, 4], [51, 120, 3]) +
      dots(blue, [3, 20, 1.6], [22, -9, 1.7], [132, 50, 1.7], [111, 114, 2], [36, 112, 1.6]),
    extra: p('FFF1C0', 'M97 60A12 12 0 1 1 81 45Q78 64 97 60Z'),
    mark:
      p('5253B7', 'M0 11L56 10Q48 42 43 55L42 120L0 94Z') +
      line(light, 1.25, 'M14 46L32 39L44 30L42 48L32 39L25 64L34 81L51 102') +
      glints(
        'FFF4C6',
        [14, 46, 5],
        [32, 39, 6],
        [44, 30, 4],
        [42, 48, 4],
        [25, 64, 5],
        [34, 81, 4],
        [51, 102, 5],
      ) +
      dots(light, [24, 50, 1.3], [24, 75, 1.6], [36, 32, 1.3], [29, 56, 1], [65, 104, 1.5]),
    tip: p(orange, 'M80 87L99 59H80Z M87 107Q105 92 114 86L126 95V112Z'),
    eye: line(night, 3.6, 'M81 26Q88 33 95 26'),
    head: rot(
      -11,
      65,
      12,
      p(orange, 'M35 11C35-23 83-29 91 10Z') +
        c('FFF1C0', 58, -19, 8) +
        rect(sun, 31, 7, 65, 12, 4) +
        line('E58625', 2.5, 'M39 11V15M47 11V15M55 11V15M63 11V15M71 11V15M79 11V15M87 11V15'),
    ),
  });
}
{
  const deep = '073E47',
    mint = '70E5BE',
    lime = 'D4F674',
    aqua = '18B8A5',
    gold = 'FFE050';
  add('debugger', 'Debugger', deep, {
    base: mint,
    fin: gold,
    mark:
      p(aqua, 'M10 7L49 11L32 32L19 56L31 88L41 108L0 88Z M56 27L64 53L44 70Z') +
      dots(
        deep,
        [24, 43, 2.3],
        [34, 39, 2],
        [28, 51, 2],
        [35, 48, 1.5],
        [36, 89, 2],
        [30, 81, 2.6],
        [40, 94, 1.6],
      ),
    sky:
      ring('24A99B', 2, 118, 14, 4) +
      ring('24A99B', 1.6, 108, 6, 2.4) +
      ring('24A99B', 2, 8, 92, 4) +
      c('24A99B', 2, 82, 2),
    frames:
      clip('strap', body, p('102831', 'M27 19Q58 19 81 23V31Q56 26 26 27Z')) +
      rect('102831', 67, 13, 42, 28, 11) +
      rect(lime, 71, 16, 34, 22, 9) +
      rect(deep, 74, 19, 28, 16, 6) +
      line(mint, 2, 'M79 26L82 23'),
    extra:
      p(gold, 'M52 68Q60 73 69 67C66 50 90 50 86 66Q80 71 82 75Q76 84 62 80Q54 79 52 68Z') +
      p('F7923D', 'M83 61L92 63Q90 68 83 67Z') +
      c(ink, 79, 60.5, 1.7) +
      p('F4A432', 'M60 73Q66 75 72 71Q71 79 65 77Z') +
      line('3BC1BD', 2.6, 'M53 81H81M61 87H75'),
  });
}
{
  const rose = 'FFCAD2',
    dark = '24203C',
    colors = ['FF5264', 'FF893D', 'FFDE5F', '31CC83', '4199FF', '955CE9'];
  add('heart-on-sleeve', 'Pride', rose, {
    base: dark,
    fin: dark,
    mark:
      colors
        .map((f, i) =>
          p(
            f,
            'M' +
              (59 + i * 1.6) +
              ' ' +
              (9 + i * 3.4) +
              ' C' +
              (6 + i * 4.6) +
              ' ' +
              (16 + i * 3.6) +
              ' ' +
              (-11 + i * 5.2) +
              ' ' +
              (105 - i * 3.6) +
              ' ' +
              (54 + i * 1.2) +
              ' ' +
              (114 - i * 3.35) +
              ' L82 65Z',
          ),
        )
        .join('') + p(dark, 'M69 29C34 37 20 77 62 94L85 65Z'),
    tip: rot(6, 99, 86, colors.map((f, i) => rect(f, 64, 60 + i * 8.1, 72, 8.5)).join('')),
    eye: heart('FF6579', 88, 27, 11),
    extra: heart('F4486A', 114, 15, 5.8) + heart('F4486A', 103, 6, 4.1) + heart('F4486A', 95, -1, 2.7),
    sky: glints('FFF8ED', [9, 23, 6], [20, 10, 3.5], [127, 66, 6], [18, 106, 5], [32, 114, 3]),
  });
}
{
  const deep = '553063',
    base = 'C8B6FF',
    red = 'FB3958',
    bat = '150F27',
    wine = '931D4C';
  add('count-byte', 'Count Byte', deep, {
    base,
    fin: red,
    sky:
      c('FFDA9B', 28, 3, 10) +
      c(deep, 33, -1, 9) +
      glints('E6D7FF', [117, 6, 4], [131, 52, 6], [44, -3, 3], [13, 100, 4]) +
      dots('AC87DD', [10, 28, 1.7], [127, 74, 1.4], [105, -7, 2]),
    back:
      p(red, 'M39 35L19 18Q17 36 18 51L41 54Z') +
      p(bat, 'M28 31Q-4 41-6 80Q5 72 11 81Q16 72 22 78L34 65Z'),
    mark:
      p(bat, 'M-2 5H119L100 14Q90 14 78 22Q67 17 57 26Q47 43 18 56L-6 78Z') +
      p('916CC6', 'M51 44Q27 78 63 104Q33 100 23 71Z') +
      p(wine, 'M10 60Q40 51 63 34L71 45L46 74L33 61L15 83Z'),
    tip: p(wine, 'M78 97L106 70L91 93L116 103L75 102Z'),
    eye:
      c(bat, 88, 27, 6.7) +
      c(red, 89, 27, 4.5) +
      p(bat, 'M89 23Q92 27 89 31Q86 27 89 23Z') +
      line(bat, 3, 'M80 21L94 24'),
    face: p(white, 'M88 38L96 36L94 49Z M102 34L110 30L107 44Z'),
    clasp:
      p(red, 'M19 45L36 52L48 40L54 58L38 56L26 65Z') + c('FFE389', 37, 54, 5.7) + c(wine, 37, 54, 3.3),
  });
}
{
  const dark = '202139',
    amber = 'FFB638',
    gold = 'E7A333',
    smoke = '3D405C';
  add('old-school', 'Old School', 'B7DBD3', {
    base: amber,
    fin: dark,
    center: 46,
    size: 177,
    mark:
      p('FFE377', 'M65 31Q86 39 118 26L121 56L76 56Z M54 48Q25 62 32 92Q39 113 72 115L90 94Z') +
      p('E97A33', 'M9 24L47 26L11 60L-2 70Z'),
    tip: p(amber, 'M85 83L88 77L110 110L101 111Z'),
    frames:
      ring(dark, 2.7, 88, 26, 10.5) +
      line(dark, 1.6, 'M79 32Q67 46 58 34L54 26') +
      line(white, 2, 'M83 22L85 21'),
    head: move(
      0,
      3.2,
      1,
      rot(
        -14,
        55,
        11,
        rect(dark, 31, -27, 49, 40, 4) +
          rect(smoke, 38, -23, 6, 24, 2) +
          rect('DC6040', 31, -2, 49, 10) +
          rect(dark, 20, 6, 72, 8, 4) +
          rect(gold, 61, -2, 11, 8, 1.5) +
          rect(dark, 64, 0, 5, 4),
      ),
    ),
    face: rot(
      -8,
      102,
      40,
      p(dark, 'M102 40C94 26 89 54 76 40Q81 57 102 44Q126 57 129 36C120 53 110 26 102 40Z'),
    ),
    sky: glints(white, [12, 82, 6], [111, 1, 5], [117, -8, 2.7], [32, 105, 3.5]),
  });
}
{
  const deep = '14132E',
    base = '4749AE',
    cyan = '52F5E6',
    hot = 'FF478C',
    dark = '11122D';
  let grid = '';
  for (let i = -16; i < 160; i += 16) grid += 'M' + i + ' -24V150M-24 ' + i + 'H150';
  add('overclocked', 'Overclocked', deep, {
    base,
    fin: cyan,
    sky:
      line('27234D', 0.75, grid) +
      p(hot, 'M-4 25H10V28H-4Z M0 32H6V34H0Z M122 49H138V52H122Z M119 56H128V58H119Z') +
      p(cyan, 'M105 5H125V7H105Z M117 0H135V2H117Z M4 96H18V99H4Z'),
    mark:
      p('6265DF', 'M16 62L30 45L48 45L60 33L70 33V58L45 74V91Z') +
      line(
        cyan,
        2.2,
        'M11 49H19L40 28H54M18 63H25L46 42M28 60V77L47 96M33 28L41 20H64M29 102H41L47 108H63',
      ) +
      dots(cyan, [53, 28, 3.5], [46, 42, 3.2], [28, 77, 3.5], [62, 108, 3], [62, 20, 3.3]),
    tip: p('179EB9', 'M76 91H89V86H94V98H102V104H118V111H76Z M98 66H104V72H98Z'),
    frames:
      p(dark, 'M55 22H81V30H55L50 26Z') +
      p(hot, 'M56 15H108L115 23L106 38H74L63 31Z') +
      p(dark, 'M61 18H107L111 24L104 34H75L66 29Z') +
      p(cyan, 'M83 21H90L82 31H75Z M94 21H98L90 31H86Z') +
      rect(hot, 54, 20, 6, 10, 1),
    extra: p(cyan, 'M65 58H70V63H65Z M70 63H75V68H70Z M65 68H70V73H65Z') + rect(hot, 78, 68, 10, 5),
  });
}
{
  const deep = '253348',
    red = 'FF5E39',
    paper = 'FFF6DF',
    blue = '467DA8';
  add('koi', 'Koi', blue, {
    base: paper,
    fin: paper,
    mark:
      p(
        red,
        'M40 24Q55 32 50 44C42 55 29 46 27 64Q8 74 4 55V25Z M69 6Q85 20 72 26Q70 33 58 33L46 14Z M18 83Q27 77 38 83L48 95Q40 97 40 108H11Z M99 33Q94 23 108 15L123 32Z',
      ) +
      p(
        deep,
        'M23 32Q27 48 5 60L0 33Z M47 16Q47 28 38 31L24 28Z M65 51Q50 41 54 33L72 40Z M9 74Q25 84 34 69Q41 66 45 67V59H29Q19 59 9 74Z M51 111Q47 98 58 92L69 99Q71 114 51 111Z',
      ) +
      dots(deep, [37, 39, 3.7], [31, 48, 2.2], [61, 26, 3], [32, 87, 2.8], [39, 92, 1.9]),
    tip:
      p(red, 'M88 82Q109 87 107 71L119 64H86Z M72 99C88 83 108 93 100 110H75Z') +
      p(deep, 'M103 109Q108 96 118 99L125 89L130 104Z') +
      c(deep, 93, 92, 3.6),
    eye: c(deep, 88, 27, 5.5),
    sky:
      line(
        '78B6D6',
        1.8,
        'M1 53Q-17 52-17 48T4 42M113 20Q147 25 112 31M105 11C157 13 156 38 108 40M32 97C-14 102 5 115 46 113M19 93C-37 108 5 121 32 120M105 122Q155 121 147 111',
      ) + dots('B9DDE9', [116, 6, 2], [121, -3, 3.1], [9, 80, 2.2], [1, 74, 1.6]),
  });
}
{
  const dark = '312064',
    lilac = 'ABA0FF',
    violet = '7957D7',
    gold = 'FFCA49',
    bone = 'FFF4C7';
  add('root-access', 'Root Access', dark, {
    base: gold,
    fin: lilac,
    center: 45,
    size: 182,
    mark:
      p('F5953A', 'M25 20L63 19Q33 50 23 86L2 75Z M61 30L42 76L64 59Z') +
      glints(bone, [33, 40, 8], [25, 58, 5], [30, 76, 6], [44, 94, 4], [43, 29, 4]),
    tip: p(violet, 'M77 95Q92 94 97 79L97 91L112 97Q102 96 94 111L79 110Z') + sparkle(bone, 89, 97, 5),
    sky:
      glints(bone, [116, 4, 7], [129, 56, 4], [12, 100, 5], [7, 11, 4], [27, -10, 3], [18, 87, 3]) +
      dots(lilac, [128, -4, 1.7], [3, 25, 1.8], [119, 48, 2.4], [108, 112, 1.8], [23, 104, 1.4]),
    eye: c(dark, 88, 27, 7.9) + sparkle(bone, 88, 27, 6),
    head:
      p(lilac, 'M16 26Q23 14 39 10Q38-27 73-36Q63-25 69-16L84 2Q93 2 103 9Q59 12 16 26Z') +
      p(violet, 'M37 11Q40-19 60-29Q51-14 58 8Z') +
      p(gold, 'M38 4L77-6L83 2L37 12Z') +
      sparkle(bone, 56, -13, 7) +
      sparkle(bone, 45, -3, 3),
    extra: line(bone, 4, 'M59 83L77 65') + line(violet, 4, 'M74 68L79 63') + sparkle(gold, 81, 61, 13),
  });
}
{
  const dark = '492C32',
    cream = 'FFE5AC',
    brown = 'B5693B',
    red = 'AD2431',
    bg = 'F5A450';
  add('coffee-break', 'Coffee Break', bg, {
    base: cream,
    fin: dark,
    mark:
      p(
        brown,
        'M0 20L48 7Q50 32 29 40L12 50L3 80Z M19 69Q37 83 46 74L50 95Q27 96 19 69Z M39 120L33 94Q48 106 64 100L70 117Z',
      ) + dots(brown, [43, 28, 2.6], [49, 33, 1.8], [28, 54, 3.6], [34, 47, 1.7], [34, 60, 2.2]),
    tip: p(brown, 'M81 99L109 57L97 87L124 101L94 96L82 105Z'),
    frames:
      line(red, 3.5, 'M75 27L54 23L50 26M100 27L108 26') +
      c('FFF3D4', 88, 27, 11) +
      ring(red, 3.7, 88, 27, 12.2),
    eye: p(dark, 'M82 26H94Q93 36 86 32Q82 31 82 26Z'),
    extra:
      p(dark, 'M54 67H78Q79 79 72 83H61Q54 80 54 67Z') +
      ring(dark, 3.4, 77, 73, 5) +
      rect(dark, 50, 82, 31, 3, 1.5) +
      line('FFF9E0', 2.6, 'M72 62C76 58 69 55 73 50M65 62C68 59 63 58 66 55'),
    face: dots(dark, [70, 33, 1.6], [74, 36, 1.4], [68, 38, 1.2]),
    sky: glints('FFF5D1', [112, 5, 6], [124, 12, 3], [5, 81, 4], [23, 14, 4]),
  });
}
{
  const deep = '19263B',
    base = '30BFB2',
    red = 'EE423E',
    cream = 'FFF2D7',
    gold = 'FFC93F';
  add('privateer', 'Privateer', 'FFDA79', {
    base,
    fin: red,
    center: 49,
    size: 175,
    mark:
      p(
        '13868C',
        'M12 69Q25 35 62 42L31 24L-3 38L-2 70Z M24 64Q19 81 50 107L24 116L9 73Z M63 37L39 72L77 49Z',
      ) +
      p('82E0C5', 'M54 48C23 81 41 96 74 103L83 113Q27 112 32 72Z M58 29Q81 37 121 28V46L64 48Z') +
      line(deep, 2.2, 'M28 50L34 61M33 49L39 59'),
    tip: p('AF2540', 'M89 75L98 89L114 96L83 91L75 80Z'),
    eye: line(deep, 4.2, 'M68 15L93 29L106 34') + p(deep, 'M77 24L98 20L99 27C101 42 78 46 77 24Z'),
    head: rot(
      -9,
      60,
      16,
      p(red, 'M26 12Q37 24 13 29L25 33L16 44Q36 41 38 13Z') +
        rect(red, 29, 7, 61, 11, 4) +
        p(deep, 'M25 14Q13 3 12-13Q38 0 41-13C51-32 72-29 80-13Q86-3 108-15Q106 1 94 14Z') +
        line(cream, 2.5, 'M44 -3H72M48 -3L42-8M48-3L42 2M58-3L54-7M58-3L54 1M64-3L61-7M64-3L61 1') +
        p(cream, 'M68-9Q79-9 82-3Q79 3 68 3Z') +
        c(deep, 74, -4, 1.6),
    ),
    face: ring('A8611D', 4.6, 61, 43, 7) + ring(gold, 3.5, 61, 43, 6.6),
  });
}
{
  const base = 'FE829C',
    plum = '4A1847',
    lemon = 'FFDF64',
    sun = 'FF9043';
  add('on-air', 'On Air', plum, {
    base,
    fin: lemon,
    center: 56,
    size: 165,
    mark:
      p('DF4277', 'M3 39L45 14Q24 46 17 69L-5 78Z M46 48Q20 78 55 113L85 108L72 97L43 78Z') +
      p(
        plum,
        'M32 21L38 41Q40 30 49 14Z M10 32L30 53L23 28Z M10 47L24 63L12 60Z M9 68L30 76L12 78Z M14 88L36 88L18 96Z M27 105L46 96L37 111Z M49 114L60 102L60 114Z',
      ),
    tip: p(sun, 'M83 108L95 83L106 71L97 89L121 102L98 97Z'),
    eye: line(plum, 3.8, 'M81 29Q88 18 95 29'),
    head:
      p(lemon, 'M37 26C32-7 78-21 87 13L79 12C71-7 43-1 45 24Z') +
      rot(
        15,
        51,
        32,
        rect(plum, 34, 12, 32, 42, 13) +
          rect(sun, 37, 15, 26, 36, 10) +
          rect(lemon, 43, 15, 19, 36, 9) +
          p(plum, 'M54 21L46 34H52L50 44L59 30H53Z'),
      ),
    extra: p(lemon, 'M67 56L86 50V65L82 66V56L71 59V72L67 73Z') + dots(lemon, [65, 72, 5], [80, 65, 5]),
    sky:
      line('FF85A7', 3, 'M104 7L110-1M111 12L121 8M17 96L10 103M12 89L3 92') +
      glints(lemon, [16, 16, 5], [124, 45, 6], [119, 57, 3], [47, 120, 3]),
  });
}
