import { studies } from './studies.js';
import { ink, paper } from './geometry.js';

// The object keys are stable identifiers in shared links. Keep the order of the
// nine fields in v1. New choices can be inserted anywhere within a field.
export const categories = {
  body: 'Body',
  mark: 'Markings',
  eye: 'Eyes',
  frames: 'Eyewear',
  head: 'Headwear',
  face: 'Face',
  tail: 'Tail',
  extra: 'Extras',
  bg: 'Background',
};
export const fields = Object.keys(categories);
const labels = {
  'wild-type': { body: 'Salmon', mark: 'Salmon spots', eye: 'Deep sea', tail: 'Spotted', bg: 'Bubbles' },
  'night-owl': {
    body: 'Periwinkle',
    mark: 'Constellations',
    eye: 'Sleepy',
    head: 'Beanie',
    tail: 'Sunset',
    extra: 'Moon',
    bg: 'Stars',
  },
  debugger: {
    body: 'Mint',
    mark: 'Freckles',
    frames: 'Safety goggles',
    tail: 'Lemon',
    extra: 'Rubber duck',
    bg: 'Deep sea',
  },
  'heart-on-sleeve': {
    body: 'Midnight',
    mark: 'Rainbow',
    eye: 'Heart',
    tail: 'Rainbow',
    extra: 'Hearts',
    bg: 'Blush',
  },
  'count-byte': {
    body: 'Lavender',
    mark: 'Velvet cape',
    eye: 'Vampire',
    face: 'Vampire fangs',
    tail: 'Crimson',
    bg: 'Twilight',
  },
  'old-school': {
    body: 'Amber',
    mark: 'Two-tone',
    frames: 'Monocle',
    head: 'Top hat',
    face: 'Handlebar',
    tail: 'Striped',
    bg: 'Sage',
  },
  overclocked: {
    body: 'Indigo',
    mark: 'Circuits',
    frames: 'Visor',
    tail: 'Pixelated',
    extra: 'Prompt',
    bg: 'Terminal grid',
  },
  koi: { body: 'Ivory', mark: 'Koi patches', eye: 'Slate', tail: 'Koi', bg: 'Pond' },
  'root-access': {
    body: 'Golden',
    mark: 'Stardust',
    eye: 'Star',
    head: 'Wizard',
    tail: 'Starlight',
    extra: 'Magic wand',
    bg: 'Magic',
  },
  'coffee-break': {
    body: 'Vanilla',
    mark: 'Coffee beans',
    eye: 'Unimpressed',
    frames: 'Readers',
    face: 'Freckles',
    tail: 'Mocha',
    extra: 'Coffee',
    bg: 'Sunrise',
  },
  privateer: {
    body: 'Ocean',
    mark: 'Scars',
    eye: 'Eye patch',
    head: 'Pirate',
    face: 'Gold hoop',
    tail: 'Cherry',
    bg: 'Honey',
  },
  'on-air': {
    body: 'Rose',
    mark: 'Tiger stripes',
    eye: 'Happy',
    head: 'Headphones',
    tail: 'Mango',
    extra: 'Music',
    bg: 'Plum',
  },
};
export const colors = {
  body: {
    original: paper,
    arctic: '9ADDFF',
    silver: 'B3BFC8',
    coral: 'FF6368',
    tangerine: 'FF8735',
    ink,
    green: '4ADE80',
  },
  tail: { original: '4ADE80', forest: '15803D', blue: '55B8FC', pink: 'FA83B5', paper, ink },
  bg: {
    original: ink,
    paper,
    moss: '214638',
    sky: 'BCDAFF',
    berry: '8F3456',
    slate: '30384C',
    peach: 'FFDAC5',
  },
};
const more = {
  body: {
    arctic: 'Arctic blue',
    silver: 'Silver',
    coral: 'Coral',
    tangerine: 'Tangerine',
    ink: 'Ink',
    green: 'Phosphor',
  },
  mark: { trout: 'Trout stripe', scales: 'Scales', pixel: 'Pixels' },
  eye: {
    curious: 'Curious',
    surprise: 'Surprised',
    focus: 'Determined',
    sly: 'Mischievous',
    pixel: 'Pixel',
    robot: 'Robotic',
  },
  frames: {
    round: 'Round',
    square: 'Square',
    sun: 'Sunglasses',
    aviator: 'Aviators',
    swim: 'Swim goggles',
    pixel: 'Pixel shades',
  },
  head: {
    cap: 'Baseball cap',
    backward: 'Backwards cap',
    cowboy: 'Cowboy',
    crown: 'Crown',
    grad: 'Graduation',
    beret: 'Beret',
    viking: 'Viking',
    flower: 'Flower',
    cat: 'Cat ears',
    antenna: 'Antenna',
  },
  face: {
    small: 'Small moustache',
    bushy: 'Bushy moustache',
    beard: 'Beard',
    goatee: 'Goatee',
    blush: 'Blush',
    teeth: 'Buck teeth',
  },
  tail: {
    match: 'Match body',
    contrast: 'Contrast',
    forest: 'Forest',
    blue: 'Blue',
    pink: 'Pink',
    paper: 'Paper',
    ink: 'Ink',
    metal: 'Metallic',
    glass: 'Sea glass',
    flame: 'Flame',
    trans: 'Trans pride',
    bi: 'Bi pride',
    nonbinary: 'Nonbinary pride',
    pan: 'Pan pride',
  },
  extra: {
    laptop: 'Laptop',
    keyboard: 'Keyboard',
    bone: 'Fishbone',
    rocket: 'Rocket',
    game: 'Gamepad',
    bug: 'Bug',
    cursor: 'Block cursor',
    braces: 'Braces',
    terminal: 'Terminal',
    boomerang: 'Boomerang',
  },
  bg: {
    paper: 'Paper',
    moss: 'Moss',
    sky: 'Sky',
    berry: 'Berry',
    slate: 'Slate',
    peach: 'Peach',
    geometry: 'Geometric',
    water: 'Underwater',
    clear: 'Transparent',
  },
};
const originals = { body: 'Paper', mark: 'Plain', eye: 'Original', tail: 'Phosphor', bg: 'Ink' };
export const presets = {};
export const options = {};
for (const field of fields) {
  const choices = { original: originals[field] ?? 'None' };
  for (const id of Object.keys(studies)) {
    const label = labels[id][field];
    if (label) choices[id] = label;
    if (colors[field]) colors[field][id] = studies[id][{ body: 'base', bg: 'bg', tail: 'fin' }[field]];
    presets[id] ??= {};
    presets[id][field] = label ? id : 'original';
  }
  options[field] = { ...choices, ...more[field] };
}
export const initial = Object.fromEntries(fields.map((key) => [key, 'original']));
export const starters = Object.fromEntries(Object.keys(studies).map((key) => [key, studies[key].name]));
// A few more recipes using the same wardrobe.
export const recipes = {
  borrower: [
    'The Borrower',
    { ...presets['wild-type'], head: 'cap', frames: 'round', extra: 'boomerang', bg: 'sky' },
  ],
  collector: [
    'Garbage Collector',
    { ...presets.debugger, head: 'backward', extra: 'bug', face: 'bushy', tail: 'contrast' },
  ],
  compiler: [
    'Compiler',
    { ...presets.overclocked, head: 'antenna', eye: 'robot', extra: 'braces', frames: 'square' },
  ],
  early: [
    'Early Return',
    { ...presets['coffee-break'], head: 'beret', extra: 'rocket', bg: 'moss', tail: 'flame' },
  ],
  owner: [
    'The Owner',
    { ...presets['old-school'], head: 'crown', frames: 'sun', extra: 'cursor', bg: 'berry' },
  ],
  undefined: [
    'Undefined Behavior',
    {
      ...presets['on-air'],
      head: 'cat',
      eye: 'surprise',
      mark: 'pixel',
      extra: 'game',
      tail: 'heart-on-sleeve',
    },
  ],
  err: [
    'err',
    {
      ...presets['night-owl'],
      body: 'coral',
      head: 'original',
      eye: 'surprise',
      mark: 'original',
      extra: 'bug',
    },
  ],
};
for (const [id, [name, look]] of Object.entries(recipes)) {
  presets[id] = look;
  starters[id] = name;
}

export const encode = (look) => 'v1/' + fields.map((field) => look[field]).join('.');
export const custom = (value) => /^x[0-9a-f]{6}$/.test(value);
export function decode(hash) {
  if (typeof hash !== 'string' || !hash.startsWith('v1/')) return;
  const parts = hash.slice(3).split('.');
  if (parts.length !== fields.length) return;
  const look = {};
  for (const [i, field] of fields.entries()) {
    const value = parts[i];
    if (!Object.hasOwn(options[field], value) && !(colors[field] && custom(value))) return;
    look[field] = value;
  }
  return look;
}
export function shuffle(look, locked, random = Math.random) {
  const next = { ...look };
  for (const field of fields) {
    if (locked.has(field)) continue;
    const values = Object.keys(options[field]).filter((key) => key !== look[field] && key !== 'clear');
    // Keep some space around the fish. A full outfit is only one possible look.
    next[field] =
      ['head', 'face', 'frames', 'extra'].includes(field) && random() < 0.4
        ? 'original'
        : values[Math.floor(random() * values.length)];
  }
  if (encode(next) === encode(look)) {
    const field = fields.find((key) => !locked.has(key));
    if (field) next[field] = Object.keys(options[field]).find((id) => id !== look[field]);
  }
  return next;
}
