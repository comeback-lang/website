import { colors, custom, fields, options, categories } from './catalog.js';
import { body, tail, ink, white, p, rect, c, move, g, clip, line, sparkle } from './geometry.js';
import { studies } from './studies.js';
import { hats, expression, eyewear, faces, patterns, skies, tails, objects } from './wardrobe.js';

const plain = 'original';
const luminance = (color) => {
  const [r, g, b] = color
    .match(/../g)
    .map((pair) => parseInt(pair, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const opposite = (color) => (luminance(color) > 0.22 ? ink : white);
const similar = (a, b) => {
  const x = luminance(a) + 0.05,
    y = luminance(b) + 0.05;
  return Math.max(x / y, y / x) < 1.65;
};
export function colorOf(key, value) {
  if (custom(value)) return value.slice(1);
  return (
    colors[key][value] ??
    skies[value]?.[0] ??
    { flame: 'E63C40', glass: '36C9DC', metal: '93B0C3' }[value] ??
    'FFFFFF'
  );
}
const around = (x, y, scale, el) => move(x, y, scale, g('translate(' + -x + ' ' + -y + ')', el));
const framed = (id) => ['debugger', 'overclocked', 'sun', 'aviator', 'pixel'].includes(id);
function eyes({ eye, frames, head, face }, base) {
  // Leave the lower edge of the lens above the muzzle. Monocle and readers
  // already have fitted poses for their matching moustache and freckles.
  const fitted = face === plain || (face === frames && ['old-school', 'coffee-break'].includes(face));
  const fit = (glasses) => {
    if (head === 'old-school' && frames === 'old-school' && fitted) return glasses;
    // Short arms stop at the headphones, and low brims need a lower bridge.
    const low = head === 'night-owl' || head === 'privateer';
    const scale = !fitted ? 0.69 : head === plain ? 1 : head === 'on-air' || low ? 0.77 : 0.85;
    const frame = move(0, low ? (fitted ? 2 : 0) : fitted ? 0 : -1, 1, around(88, 27, scale, glasses));
    if (head === 'on-air') return clip('arms', 'M68 0H120V50H68Z', frame);
    if (head === 'flower' || low) return clip('arms', 'M63 0H120V50H63Z', frame);
    return frame;
  };
  const lens = studies[frames]?.frames ?? eyewear[frames] ?? '';
  const onDark = framed(frames) || ((!lens || frames === 'old-school') && opposite(base) === white);
  const fg = onDark ? white : ink;
  let pupil = studies[eye]?.eye ?? expression(fg)[eye];
  if (eye === plain) {
    if (frames === 'overclocked') return fit(lens);
    if (frames === 'debugger') return fit(lens + c(white, 91, 26, 4.7));
    if (frames === 'old-school') pupil = c('202139', 88, 27, 4.2);
  }
  if (eye === 'privateer' && lens) {
    // The patch sits beneath the frames, with the strap outside the lens.
    pupil = p(fg, 'M80 23L95 20L96 27C96 38 80 38 80 23Z');
  }
  if (onDark) {
    pupil = pupil.replaceAll(/#(?:133F45|253348|191D44|4A1847|492C32|19263B|150F27|312064)/g, '#FFF4D9');
    if (eye === 'root-access') pupil = c(white, 88, 27, 8) + sparkle('372651', 88, 27, 6);
    if (eye === 'heart-on-sleeve' && lens) pupil = pupil.replace('#FF6579', '#FF98AA');
  }
  if (!lens) {
    if (eye === 'privateer' && face !== plain && face !== 'privateer')
      return around(88, 25, 0.72, pupil);
    if (eye === 'heart-on-sleeve' && similar(base, 'FF6579'))
      pupil = pupil.replace('#FF6579', opposite(base));
    return pupil;
  }
  let frame = lens;
  if (frames === 'old-school' && onDark) {
    frame = frame.replaceAll('#202139', '#FFF4D9');
    pupil = pupil.replaceAll('#202139', '#FFF4D9');
  }
  if (frames === 'overclocked')
    frame = frame.replace('M83 21H90L82 31H75Z M94 21H98L90 31H86Z', 'M103 21H107L101 30H97Z');
  const scale = frames === 'old-school' || frames === 'coffee-break' ? 1 : 0.78;
  return fit(frame + around(88, 27, scale, pupil));
}
function adapt(shapes, background, palette) {
  return shapes.replace(/#([0-9A-F]{6})/g, (original, hex) => {
    if (!palette[hex] || !similar(hex, background)) return original;
    const other = palette[hex];
    return '#' + (similar(other, background) ? opposite(background) : other);
  });
}
export function framing(head) {
  const hat = studies[head];
  if (hat?.size) return [hat.size, hat.center];
  if (head === plain) return [160, 61];
  return [174, 51];
}
// The shape is fixed. Only the camera changes, to fit the tallest hat inside a circle.
// The background, body and tail colors remain independent of the site's theme.
export function layers(look) {
  const { body: coat, mark, head, frames, face, tail: fin, extra, bg } = look;
  const base = colorOf('body', coat),
    backdrop = colorOf('bg', bg);
  const accent = opposite(base),
    fg = opposite(backdrop);
  const color = fin === 'match' ? base : fin === 'contrast' ? accent : colorOf('tail', fin);

  const original = fields.every((key) => look[key] === plain);
  const sky = studies[bg]?.sky ?? skies[bg]?.[1] ?? '';
  const transparent = bg === 'clear';
  const surface = transparent ? '' : rect(backdrop, 0, 0, 128, 128);
  const stripes = studies[mark];
  let pattern = stripes?.mark ?? patterns(accent)[mark] ?? '';
  // On a new body the empty part of Pride's rainbow must keep the chosen color.
  if (mark === 'heart-on-sleeve') pattern = pattern.replace('#24203C', '#' + base);
  let crown = studies[head]?.head ?? hats[head] ?? '';
  let mouth = studies[face]?.face ?? faces[face] ?? '';
  let prop =
    studies[extra]?.extra ??
    objects(extra === 'cursor' ? (similar('4ADE80', backdrop) ? '15803D' : '4ADE80') : fg)[extra] ??
    '';
  if (extra === 'heart-on-sleeve' && head !== plain) prop = move(54, 12, 0.6, prop);
  if (extra === 'laptop' || extra === 'terminal') prop = around(69, 73, 0.8, prop);
  if (extra === 'on-air' && face === 'old-school') prop = move(-1, 5, 1, prop);
  if (face === 'privateer' && (head === 'on-air' || frames === 'old-school'))
    mouth = move(62, 6, 0.8, mouth);
  if (face === 'coffee-break' && head === 'on-air') mouth = move(18, 9, 0.76, mouth);
  if (face === 'blush' && frames !== plain) mouth = c('EA3658', 71, 35, 3.1) + c('EA3658', 107, 30, 2.2);
  if (frames === 'old-school' && ['blush', 'coffee-break'].includes(face)) mouth = move(0, 4, 1, mouth);
  if (frames !== plain) {
    if (face === 'teeth' || face === 'count-byte') mouth = move(3, 2, 1, mouth);
    if (face === 'bushy') mouth = move(0, 2, 1, mouth);
  }
  if (face === 'beard' || face === 'goatee' || face === 'bushy') {
    prop = extra === 'heart-on-sleeve' ? prop : move(64, 72, 0.76, g('translate(-70 -68)', prop));
  }
  if (extra === 'night-owl' && face !== 'original' && face !== 'coffee-break')
    prop = move(-8, 7, 1, prop);
  if (head === 'on-air' && mark === 'count-byte') pattern = pattern.replace('#150F27', '#382858');
  const clasp =
    mark === 'count-byte'
      ? head === 'on-air'
        ? move(-3, 28, 0.75, stripes.clasp)
        : head === 'privateer'
          ? move(1, 5, 1, stripes.clasp)
          : stripes.clasp
      : '';
  // A dark hat, mug or moustache should stay visible on ink. Only change
  // accessory pigments, never the user's chosen body, fin or background.
  if (bg !== head)
    crown = adapt(crown, backdrop, {
      202139: '61699F',
      '19263B': '465F93',
      222140: '6661AE',
      494582: '8676DB',
      E38E46: '994920',
      FFCE47: 'BA6412',
      FF94C2: 'B32D7F',
      '4175E3': '94D4FF',
      EE423E: 'AC213B',
    });
  if (bg !== face && face !== 'coffee-break')
    mouth = adapt(mouth, backdrop, {
      202139: 'A2ABDA',
      222140: 'A2ABDA',
      '68371F': 'DE956F',
      '89402E': 'DF8958',
      FFFFFF: '736697',
    });
  if (face === 'coffee-break' && similar('492C32', base)) mouth = mouth.replaceAll('#492C32', '#FFE5AC');
  if (bg !== extra)
    prop = adapt(prop, backdrop, {
      '492C32': 'E1A575',
      FFF9E0: '633A23',
      222140: '6661AE',
      FFDF64: '933061',
      FFE050: 'F79326',
      FFF4C7: '5847A5',
      FFF1C0: '614E98',
      FFF4D9: '575697',
      F4486A: 'B92355',
      FF8437: '922435',
    });
  const samePalette = coat === bg && Object.hasOwn(studies, coat);
  const gap = transparent || (!samePalette && similar(base, backdrop));
  const boundary = (d, needed) => (needed ? line(fg, 2.2, d) : '');
  // Give close colors a narrow boundary without filling in the tail gap.
  const bodyArt = original
    ? '<path fill="#F4F4F0" fill-rule="evenodd" d="' +
      body +
      ' M82.5 27 a5.5 5.5 0 1 0 11 0 a5.5 5.5 0 1 0 -11 0Z"/>'
    : boundary(body, gap) + p(base, body) + clip('coat', body, pattern);
  const tailArt =
    boundary(
      tail,
      transparent || (!tails[fin] && fin !== 'heart-on-sleeve' && similar(color, backdrop)),
    ) +
    p(color, tail) +
    clip('fin', tail, studies[fin]?.tip ?? tails[fin] ?? '');
  const eyeArt = original ? '' : eyes(look, base);
  return {
    surface,
    sky,
    back: stripes?.back ?? '',
    bodyArt,
    tailArt,
    clasp,
    eyeArt,
    crown,
    mouth,
    prop,
  };
}
export function illustration(look, uid = 'comby', size = 1024, transparent = false) {
  const { surface, sky, ...parts } = layers(look);
  const drawing = (transparent ? '' : sky) + Object.values(parts).join('');
  const [span, cy] = framing(look.head);
  const original = fields.every((key) => look[key] === plain);
  const description = fields
    .map((f) => categoriesText(f, f === 'bg' && transparent ? 'clear' : look[f]))
    .join(', ');
  const art =
    (transparent ? '' : surface) +
    (original
      ? move(14, 15.2, 0.8, drawing)
      : move(64, 64, 128 / span, g('translate(-64 ' + -cy + ')', drawing)));
  // Each thumbnail needs its own local fragment references.
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 128 128" role="img" aria-label="Comby · ' +
    description +
    '">' +
    art.replaceAll('id="', 'id="' + uid + '-').replaceAll('url(#', 'url(#' + uid + '-') +
    '</svg>'
  );
}
function categoriesText(field, value) {
  return categories[field] + ' ' + (options[field][value] ?? '#' + value.slice(1));
}
